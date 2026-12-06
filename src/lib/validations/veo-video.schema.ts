import { z } from "zod";

export const GEMINI_VIDEO_MODEL_ID = "gemini-omni-1.2-flash" as const;

export const videoResolutionSchema = z.enum(["360p", "720p", "1080p"]);
export type VideoResolution = z.infer<typeof videoResolutionSchema>;

export const veoAspectRatioSchema = z.enum(["9:16", "16:9"]);
export type VeoAspectRatio = z.infer<typeof veoAspectRatioSchema>;

export const veoDurationSchema = z.union([
  z.literal(5),
  z.literal(8),
  z.literal(10),
  z.literal(15),
]);
export type VeoDurationSeconds = z.infer<typeof veoDurationSchema>;

export const startVeoJobSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(1, "กรุณาระบุรายละเอียดฉากวิดีโอ (Prompt)")
    .max(4000, "Prompt ยาวเกินขีดจำกัด"),
  resolution: videoResolutionSchema.default("720p"),
  aspectRatio: veoAspectRatioSchema.default("9:16"),
  durationSeconds: veoDurationSchema.default(8),
  sourceImageUrl: z.string().trim().min(1).max(2048).optional(),
});

export type StartVeoJobInput = z.infer<typeof startVeoJobSchema>;

export const updateDailyVideoQuotaSchema = z.object({
  dailyVideoQuota: z.coerce
    .number()
    .int("โควตาต้องเป็นจำนวนเต็ม")
    .min(0, "โควตาต้องไม่ติดลบ")
    .max(100, "กำหนดโควตาได้สูงสุด 100 คลิปต่อวัน"),
});

export type UpdateDailyVideoQuotaInput = z.infer<typeof updateDailyVideoQuotaSchema>;
