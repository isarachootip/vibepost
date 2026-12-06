import type {
  VeoAspectRatio,
  VeoDurationSeconds,
  VideoResolution,
} from "@/lib/validations/veo-video.schema";
import { formatGeminiVideoErrorThai } from "./veo-pricing.service";
import type { VeoSourceImagePayload } from "./veo-media-io.service";

export {
  loadSourceImageForVeo,
  downloadVeoVideoToUploads,
  type VeoSourceImagePayload,
} from "./veo-media-io.service";

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

interface InteractionContentPart {
  type?: string;
  uri?: string;
  data?: string;
  mime_type?: string;
  text?: string;
}

interface GeminiInteractionPayload {
  id?: string;
  status?: string;
  error?: { message?: string; code?: number; status?: string };
  outputs?: InteractionContentPart[];
  output_video?: { uri?: string; data?: string; mime_type?: string };
  steps?: Array<{ type?: string; content?: InteractionContentPart[] }>;
}

export type VeoOperationCheckResult =
  | { status: "PROCESSING" }
  | { status: "COMPLETED"; videoUri?: string; videoBase64?: string; mimeType?: string }
  | { status: "FAILED"; errorMessage: string };

function extractInteractionVideoOutput(
  data: GeminiInteractionPayload
): { videoUri?: string; videoBase64?: string; mimeType?: string } | null {
  const candidates: InteractionContentPart[] = [];
  if (Array.isArray(data.steps)) {
    for (const step of data.steps) {
      if (Array.isArray(step.content)) candidates.push(...step.content);
    }
  }
  if (Array.isArray(data.outputs)) {
    candidates.push(...data.outputs);
  }
  if (data.output_video) {
    candidates.push({ type: "video", ...data.output_video });
  }

  for (const part of candidates) {
    const isVideo = part.type === "video" || part.mime_type?.startsWith("video/");
    if (!isVideo) continue;
    if (part.uri) return { videoUri: part.uri, mimeType: part.mime_type ?? "video/mp4" };
    if (part.data) return { videoBase64: part.data, mimeType: part.mime_type ?? "video/mp4" };
  }
  return null;
}

export async function startVeoLongRunningOperation(params: {
  apiKey: string;
  modelName: string;
  englishPrompt: string;
  resolution: VideoResolution;
  aspectRatio: VeoAspectRatio;
  durationSeconds: VeoDurationSeconds;
  sourceImage?: VeoSourceImagePayload;
  fetchFn?: typeof fetch;
}): Promise<{ operationName: string }> {
  const fetchImpl = params.fetchFn ?? fetch;
  const input = params.sourceImage
    ? [
        {
          type: "image",
          data: params.sourceImage.base64Bytes,
          mime_type: params.sourceImage.mimeType,
        },
        { type: "text", text: params.englishPrompt },
      ]
    : params.englishPrompt;

  const res = await fetchImpl(`${GEMINI_API_BASE}/interactions`, {
    method: "POST",
    headers: {
      "x-goog-api-key": params.apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: params.modelName,
      background: true,
      input,
      response_format: {
        type: "video",
        delivery: "uri",
        resolution: params.resolution,
        aspect_ratio: params.aspectRatio,
        duration: `${params.durationSeconds}s`,
      },
    }),
  });

  const data = (await res.json().catch(() => ({}))) as GeminiInteractionPayload;
  if (!res.ok || !data.id) {
    throw new Error(formatGeminiVideoErrorThai(data.error?.message ?? "", res.status));
  }

  return { operationName: `interactions/${data.id}` };
}

export async function checkVeoOperationState(params: {
  apiKey: string;
  operationName: string;
  fetchFn?: typeof fetch;
}): Promise<VeoOperationCheckResult> {
  const cleanOp = params.operationName.replace(/^\/+/, "");
  if (!cleanOp.startsWith("interactions/")) {
    return {
      status: "FAILED",
      errorMessage:
        "งานนี้สร้างด้วยโมเดล Veo 3.1 Preview เดิมที่ Google ปิดให้บริการแล้ว กรุณาสั่งสร้างใหม่ด้วย Gemini Video AI (คืนโควตาให้แล้ว)",
    };
  }

  const fetchImpl = params.fetchFn ?? fetch;
  const res = await fetchImpl(`${GEMINI_API_BASE}/${cleanOp}`, {
    method: "GET",
    headers: { "x-goog-api-key": params.apiKey },
  });

  const data = (await res.json().catch(() => ({}))) as GeminiInteractionPayload;
  if (!res.ok) {
    return {
      status: "FAILED",
      errorMessage: formatGeminiVideoErrorThai(data.error?.message ?? "", res.status),
    };
  }

  const state = (data.status ?? "").toLowerCase();
  if (state === "queued" || state === "in_progress") {
    return { status: "PROCESSING" };
  }

  if (state === "failed" || state === "cancelled" || data.error) {
    return {
      status: "FAILED",
      errorMessage: formatGeminiVideoErrorThai(
        data.error?.message || "Gemini Video AI ประมวลผลล้มเหลว"
      ),
    };
  }

  const media = extractInteractionVideoOutput(data);
  if (!media) {
    return {
      status: "FAILED",
      errorMessage: "ไม่พบไฟล์วิดีโอในผลลัพธ์จาก Gemini Video AI (คืนโควตาให้แล้ว)",
    };
  }

  return { status: "COMPLETED", ...media };
}
