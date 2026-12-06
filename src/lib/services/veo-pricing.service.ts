import type {
  VeoDurationSeconds,
  VideoResolution,
} from "@/lib/validations/veo-video.schema";

const USD_PER_SECOND_BY_RESOLUTION: Record<VideoResolution, number> = {
  "360p": 0.04,
  "720p": 0.07,
  "1080p": 0.14,
};

const THB_PER_USD = 34.5;

export function estimateGeminiVideoCostUsd(
  resolution: VideoResolution,
  durationSeconds: VeoDurationSeconds
): number {
  const perSecond = USD_PER_SECOND_BY_RESOLUTION[resolution];
  return Number((perSecond * durationSeconds).toFixed(2));
}

export function estimateGeminiVideoCostThb(costUsd: number): number {
  return Number((costUsd * THB_PER_USD).toFixed(2));
}

export function formatGeminiVideoErrorThai(
  rawMessage: string,
  httpStatus?: number
): string {
  const text = rawMessage.trim();
  const lower = text.toLowerCase();

  if (
    httpStatus === 403 ||
    lower.includes("billing") ||
    lower.includes("free tier") ||
    lower.includes("paid") ||
    lower.includes("permission_denied")
  ) {
    return "API Key นี้ยังไม่ได้เปิดใช้งาน Paid Billing บน Google AI Studio — โมเดลสร้างวิดีโอ Gemini Omni 1.2 Flash ไม่มี Free Tier กรุณาผูกบัตร/เปิด Billing ใน Google AI Studio แล้วลองใหม่ครับ";
  }

  if (
    httpStatus === 429 ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("resource_exhausted") ||
    lower.includes("resource exhausted")
  ) {
    return "เกินโควตาหรือ Rate Limit ของ Gemini API ชั่วคราว กรุณารอสักครู่แล้วลองใหม่อีกครั้ง (ระบบคืนโควตารายวันของ Workspace ให้แล้ว)";
  }

  if (
    httpStatus === 404 ||
    lower.includes("is not found") ||
    lower.includes("not_found")
  ) {
    return `ไม่พบโมเดลวิดีโอที่เรียกใช้งานบน Gemini API Key นี้ (${text || "HTTP 404"}) กรุณาตรวจสอบสิทธิ์การเข้าถึงโมเดล gemini-omni-1.2-flash ใน Google AI Studio`;
  }

  if (
    lower.includes("safety") ||
    lower.includes("policy") ||
    lower.includes("blocked") ||
    lower.includes("rai")
  ) {
    return "เนื้อหาหรือภาพต้นทางติดตัวกรองความปลอดภัยของ Google (Safety Filter) กรุณาปรับคำบรรยายหรือเปลี่ยนภาพต้นทางแล้วลองใหม่ (คืนโควตาให้แล้ว)";
  }

  if (httpStatus === 400 || lower.includes("invalid_argument")) {
    return `ข้อมูลคำขอสร้างวิดีโอไม่ถูกต้อง กรุณาตรวจสอบรูปภาพต้นทางและคำบรรยายอีกครั้ง (${text || "HTTP 400"})`;
  }

  if (!text) {
    return httpStatus
      ? `Gemini Video AI ปฏิเสธคำขอ (HTTP ${httpStatus})`
      : "เกิดข้อผิดพลาดระหว่างสร้างวิดีโอด้วย Gemini Video AI";
  }

  return text;
}
