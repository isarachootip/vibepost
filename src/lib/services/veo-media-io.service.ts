import crypto from "crypto";
import path from "path";
import { mkdir, readFile, writeFile } from "fs/promises";
import { existsSync } from "fs";

export interface VeoSourceImagePayload {
  base64Bytes: string;
  mimeType: string;
}

function extToMime(ext: string): string {
  const clean = ext.toLowerCase();
  if (clean === "png") return "image/png";
  if (clean === "webp") return "image/webp";
  return "image/jpeg";
}

export async function loadSourceImageForVeo(
  sourceImageUrl: string,
  uploadDir: string
): Promise<VeoSourceImagePayload> {
  if (sourceImageUrl.includes("/api/files/")) {
    const rawName = sourceImageUrl.split("/api/files/").pop()?.split("?")[0] ?? "";
    const safeName = path.basename(rawName);
    const localPath = path.join(uploadDir, safeName);
    if (safeName && existsSync(localPath)) {
      const buf = await readFile(localPath);
      const ext = safeName.split(".").pop() ?? "jpg";
      return { base64Bytes: buf.toString("base64"), mimeType: extToMime(ext) };
    }
  }

  if (!sourceImageUrl.startsWith("https://")) {
    throw new Error("รูปภาพต้นทางสำหรับ Image-to-Video ต้องเป็นไฟล์ในระบบหรือ HTTPS URL");
  }

  const res = await fetch(sourceImageUrl);
  if (!res.ok) {
    throw new Error(`ไม่สามารถดึงรูปภาพต้นทางได้ (HTTP ${res.status})`);
  }
  const contentType = res.headers.get("content-type")?.split(";")[0]?.trim() || "image/jpeg";
  const buf = Buffer.from(await res.arrayBuffer());
  return { base64Bytes: buf.toString("base64"), mimeType: contentType };
}

export async function downloadVeoVideoToUploads(params: {
  videoUri?: string;
  videoBase64?: string;
  apiKey: string;
  uploadDir: string;
  publicBaseUrl: string;
}): Promise<{ fileName: string; publicUrl: string }> {
  let buffer: Buffer;
  if (params.videoUri) {
    const res = await fetch(params.videoUri, {
      headers: { "x-goog-api-key": params.apiKey },
    });
    if (!res.ok) {
      throw new Error(`ดาวน์โหลดไฟล์วิดีโอจาก Gemini Video AI ไม่สำเร็จ (HTTP ${res.status})`);
    }
    buffer = Buffer.from(await res.arrayBuffer());
  } else if (params.videoBase64) {
    buffer = Buffer.from(params.videoBase64, "base64");
  } else {
    throw new Error("ไม่พบข้อมูลวิดีโอสำหรับบันทึกไฟล์");
  }

  if (!existsSync(params.uploadDir)) {
    await mkdir(params.uploadDir, { recursive: true });
  }
  const fileName = `gemini-vid-${Date.now()}-${crypto.randomBytes(8).toString("hex")}.mp4`;
  await writeFile(path.join(params.uploadDir, fileName), buffer);
  return {
    fileName,
    publicUrl: `${params.publicBaseUrl.replace(/\/+$/, "")}/api/files/${fileName}`,
  };
}
