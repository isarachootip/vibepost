import assert from "node:assert/strict";
import {
  GEMINI_VIDEO_MODEL_ID,
  startVeoJobSchema,
  updateDailyVideoQuotaSchema,
} from "../src/lib/validations/veo-video.schema";
import {
  getBangkokDayRange,
  evaluateDailyVideoQuota,
} from "../src/lib/services/veo-quota.service";
import {
  estimateGeminiVideoCostUsd,
  estimateGeminiVideoCostThb,
  formatGeminiVideoErrorThai,
} from "../src/lib/services/veo-pricing.service";
import {
  startVeoLongRunningOperation,
  checkVeoOperationState,
} from "../src/lib/services/veo-client.service";
import {
  advanceProcessingVeoJobs,
  type ProcessingJobRecord,
  type VeoJobPollerStore,
} from "../src/lib/services/veo-job-poller.service";

export async function runVeoFlowTests(): Promise<void> {
  // 1. Zod schema defaults & strict constraints (resolution, duration, aspect ratio)
  {
    const def = startVeoJobSchema.safeParse({ prompt: "Thai street food sizzling wok" });
    assert.equal(def.success, true);
    if (def.success) {
      assert.equal(def.data.resolution, "720p");
      assert.equal(def.data.aspectRatio, "9:16");
      assert.equal(def.data.durationSeconds, 8);
    }
    assert.equal(
      startVeoJobSchema.safeParse({ prompt: "x", resolution: "360p", durationSeconds: 5 }).success,
      true
    );
    assert.equal(
      startVeoJobSchema.safeParse({ prompt: "x", resolution: "1080p", durationSeconds: 15 }).success,
      true
    );
    assert.equal(startVeoJobSchema.safeParse({ prompt: "x", aspectRatio: "1:1" }).success, false);
    assert.equal(startVeoJobSchema.safeParse({ prompt: "x", resolution: "4k" }).success, false);
    assert.equal(startVeoJobSchema.safeParse({ prompt: "x", durationSeconds: 20 }).success, false);
    assert.equal(updateDailyVideoQuotaSchema.safeParse({ dailyVideoQuota: "10" }).success, true);
    assert.equal(updateDailyVideoQuotaSchema.safeParse({ dailyVideoQuota: -1 }).success, false);
  }

  // 2. Pricing estimates & Thai error translation
  {
    const cost360 = estimateGeminiVideoCostUsd("360p", 8);
    const cost720 = estimateGeminiVideoCostUsd("720p", 8);
    const cost1080 = estimateGeminiVideoCostUsd("1080p", 8);
    assert.ok(cost360 < cost720 && cost720 < cost1080);
    assert.equal(cost720, 0.56);
    assert.ok(estimateGeminiVideoCostThb(cost720) > 15);

    const billingErr = formatGeminiVideoErrorThai("API key not valid for paid billing", 403);
    assert.match(billingErr, /Paid Billing/);
    const notFoundErr = formatGeminiVideoErrorThai("models/foo is not found", 404);
    assert.match(notFoundErr, /ไม่พบโมเดล/);
    const quotaErr = formatGeminiVideoErrorThai("Resource exhausted quota", 429);
    assert.match(quotaErr, /โควตา|Rate Limit/);
    const safetyErr = formatGeminiVideoErrorThai("Blocked by safety policy");
    assert.match(safetyErr, /ความปลอดภัย/);
  }

  // 3. Bangkok midnight reset window & daily quota guard (failed jobs excluded)
  {
    const { start, end } = getBangkokDayRange(new Date("2026-11-17T23:30:00+07:00"));
    assert.equal(start.toISOString(), "2026-11-16T17:00:00.000Z");
    assert.equal(end.toISOString(), "2026-11-17T17:00:00.000Z");

    const allowed = evaluateDailyVideoQuota(4, 5);
    assert.equal(allowed.allowed, true);
    assert.equal(allowed.remaining, 1);
    assert.equal(evaluateDailyVideoQuota(5, 5).allowed, false);
  }

  // 4. Interactions API create (POST /v1beta/interactions) with header auth & Image-to-Video payload
  {
    let capturedUrl = "";
    let capturedHeaders: Record<string, string> = {};
    let capturedBody = "";

    const op = await startVeoLongRunningOperation({
      apiKey: "secret-gemini-key",
      modelName: GEMINI_VIDEO_MODEL_ID,
      englishPrompt: "Cinematic slow motion pour of Thai iced tea",
      resolution: "720p",
      aspectRatio: "9:16",
      durationSeconds: 8,
      sourceImage: { base64Bytes: "IMG_B64", mimeType: "image/jpeg" },
      fetchFn: (async (url: string | URL | Request, init?: RequestInit) => {
        capturedUrl = String(url);
        capturedHeaders = (init?.headers ?? {}) as Record<string, string>;
        capturedBody = String(init?.body ?? "");
        return new Response(
          JSON.stringify({ id: "v1_interaction_123", status: "in_progress" }),
          { status: 200 }
        );
      }) as typeof fetch,
    });

    assert.equal(op.operationName, "interactions/v1_interaction_123");
    assert.equal(capturedUrl, "https://generativelanguage.googleapis.com/v1beta/interactions");
    assert.ok(!capturedUrl.includes("secret-gemini-key"));
    assert.equal(capturedHeaders["x-goog-api-key"], "secret-gemini-key");

    const parsedBody = JSON.parse(capturedBody) as {
      model: string;
      background: boolean;
      input: Array<{ type: string; data?: string; mime_type?: string; text?: string }>;
      response_format: {
        type: string;
        delivery: string;
        resolution: string;
        aspect_ratio: string;
        duration: string;
      };
    };
    assert.equal(parsedBody.model, "gemini-omni-1.2-flash");
    assert.equal(parsedBody.background, true);
    assert.equal(parsedBody.input[0]?.type, "image");
    assert.equal(parsedBody.input[0]?.data, "IMG_B64");
    assert.equal(parsedBody.input[0]?.mime_type, "image/jpeg");
    assert.equal(parsedBody.input[1]?.type, "text");
    assert.equal(parsedBody.response_format.type, "video");
    assert.equal(parsedBody.response_format.delivery, "uri");
    assert.equal(parsedBody.response_format.resolution, "720p");
    assert.equal(parsedBody.response_format.aspect_ratio, "9:16");
    assert.equal(parsedBody.response_format.duration, "8s");

    await assert.rejects(
      () =>
        startVeoLongRunningOperation({
          apiKey: "free-tier-key",
          modelName: GEMINI_VIDEO_MODEL_ID,
          englishPrompt: "Test",
          resolution: "360p",
          aspectRatio: "16:9",
          durationSeconds: 5,
          fetchFn: (async () =>
            new Response(
              JSON.stringify({ error: { message: "Billing must be enabled" } }),
              { status: 403 }
            )) as typeof fetch,
        }),
      /Paid Billing/
    );
  }

  // 5. Interactions API polling handles queued/in_progress, URI delivery, Base64 delivery, and failure
  {
    const pending = await checkVeoOperationState({
      apiKey: "k",
      operationName: "interactions/v1_1",
      fetchFn: (async () =>
        new Response(JSON.stringify({ id: "v1_1", status: "in_progress" }), { status: 200 })) as typeof fetch,
    });
    assert.equal(pending.status, "PROCESSING");

    const doneUri = await checkVeoOperationState({
      apiKey: "k",
      operationName: "interactions/v1_2",
      fetchFn: (async () =>
        new Response(
          JSON.stringify({
            id: "v1_2",
            status: "completed",
            steps: [
              {
                type: "model_output",
                content: [
                  {
                    type: "video",
                    mime_type: "video/mp4",
                    uri: "https://generativelanguage.googleapis.com/v1beta/files/v1:download?alt=media",
                  },
                ],
              },
            ],
          }),
          { status: 200 }
        )) as typeof fetch,
    });
    assert.equal(doneUri.status, "COMPLETED");
    if (doneUri.status === "COMPLETED") {
      assert.ok(doneUri.videoUri?.includes("files/v1:download"));
    }

    const doneBase64 = await checkVeoOperationState({
      apiKey: "k",
      operationName: "interactions/v1_3",
      fetchFn: (async () =>
        new Response(
          JSON.stringify({
            id: "v1_3",
            status: "completed",
            outputs: [{ type: "video", mime_type: "video/mp4", data: "QUJDRA==" }],
          }),
          { status: 200 }
        )) as typeof fetch,
    });
    assert.equal(doneBase64.status, "COMPLETED");
    if (doneBase64.status === "COMPLETED") {
      assert.equal(doneBase64.videoBase64, "QUJDRA==");
    }

    const failed = await checkVeoOperationState({
      apiKey: "k",
      operationName: "interactions/v1_4",
      fetchFn: (async () =>
        new Response(
          JSON.stringify({
            id: "v1_4",
            status: "failed",
            error: { message: "Blocked by safety policy" },
          }),
          { status: 200 }
        )) as typeof fetch,
    });
    assert.equal(failed.status, "FAILED");
    if (failed.status === "FAILED") {
      assert.match(failed.errorMessage, /ความปลอดภัย/);
    }
  }

  // 6. Poller finalizes URI + Base64 jobs and marks failed jobs without stock fallback
  {
    const completedIds: string[] = [];
    const failedMessages: string[] = [];
    const jobs: ProcessingJobRecord[] = [
      { id: "job-uri", workspaceId: "ws-1", operationName: "interactions/ok-uri", modelName: GEMINI_VIDEO_MODEL_ID, estimatedCost: 0.56 },
      { id: "job-b64", workspaceId: "ws-1", operationName: "interactions/ok-b64", modelName: GEMINI_VIDEO_MODEL_ID, estimatedCost: 0.56 },
      { id: "job-fail", workspaceId: "ws-1", operationName: "interactions/fail", modelName: GEMINI_VIDEO_MODEL_ID, estimatedCost: 0.56 },
    ];
    const store: VeoJobPollerStore = {
      listProcessingJobs: async () => jobs,
      getWorkspaceGeminiKey: async () => "gem-key",
      completeJobWithMedia: async ({ jobId }) => {
        completedIds.push(jobId);
      },
      failJob: async (_jobId, reason) => {
        failedMessages.push(reason);
      },
    };

    await advanceProcessingVeoJobs({
      store,
      checkOperation: async ({ operationName }) => {
        if (operationName.endsWith("ok-uri")) {
          return { status: "COMPLETED", videoUri: "https://example.com/v.mp4" };
        }
        if (operationName.endsWith("ok-b64")) {
          return { status: "COMPLETED", videoBase64: "QUJDRA==", mimeType: "video/mp4" };
        }
        return { status: "FAILED", errorMessage: "ติดตัวกรองความปลอดภัย" };
      },
      downloadVideoToUploads: async ({ videoUri, videoBase64 }) => ({
        fileName: videoUri ? "gemini-uri.mp4" : `gemini-${videoBase64?.length ?? 0}.mp4`,
        publicUrl: "https://vibepost.online/api/files/gemini.mp4",
      }),
    });

    assert.deepEqual(completedIds, ["job-uri", "job-b64"]);
    assert.deepEqual(failedMessages, ["ติดตัวกรองความปลอดภัย"]);
  }

  console.log("  ✓ veo-flow.test.ts passed (6 assertions)");
}
