import path from "path";
import { readFile, writeFile } from "fs/promises";
import sharp from "sharp";
import type { LogoPosition } from "@/lib/validations/brand-profile.schema";

const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9._-]+$/;

export interface LogoOverlayOptions {
  position: LogoPosition;
  scale: number;
  opacity: number;
}

/**
 * Extracts a safe single-segment filename from a local `/api/files/<name>` URL.
 * Rejects external URLs and path-traversal attempts.
 */
export function extractSafeLocalFilename(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  let pathname = trimmed;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      pathname = new URL(trimmed).pathname;
    } catch {
      return null;
    }
  }

  if (!pathname.startsWith("/api/files/")) return null;
  const remainder = pathname.slice("/api/files/".length);
  if (!remainder || remainder.includes("/") || remainder.includes("\\") || remainder.includes("..")) {
    return null;
  }

  return SAFE_FILENAME_REGEX.test(remainder) ? remainder : null;
}

async function applyOpacityToPngBuffer(pngBuffer: Buffer, opacity: number): Promise<Buffer> {
  const clamped = Math.min(1, Math.max(0.1, opacity));
  if (clamped >= 0.999) return pngBuffer;

  const { data, info } = await sharp(pngBuffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 3; i < data.length; i += 4) {
    data[i] = Math.round(data[i] * clamped);
  }

  return sharp(data, {
    raw: {
      width: info.width,
      height: info.height,
      channels: info.channels,
    },
  })
    .png()
    .toBuffer();
}

function computeCornerOffset(
  baseWidth: number,
  baseHeight: number,
  logoWidth: number,
  logoHeight: number,
  position: LogoPosition
): { left: number; top: number } {
  const margin = Math.max(16, Math.round(Math.min(baseWidth, baseHeight) * 0.035));

  switch (position) {
    case "top-left":
      return { left: margin, top: margin };
    case "top-right":
      return { left: Math.max(margin, baseWidth - logoWidth - margin), top: margin };
    case "bottom-left":
      return { left: margin, top: Math.max(margin, baseHeight - logoHeight - margin) };
    case "bottom-right":
    default:
      return {
        left: Math.max(margin, baseWidth - logoWidth - margin),
        top: Math.max(margin, baseHeight - logoHeight - margin),
      };
  }
}

export async function applyLogoOverlayToBuffer(
  imageBuffer: Buffer,
  logoBuffer: Buffer,
  options: LogoOverlayOptions
): Promise<Buffer> {
  const baseMeta = await sharp(imageBuffer).metadata();
  const baseWidth = baseMeta.width ?? 1024;
  const baseHeight = baseMeta.height ?? 1024;

  const clampedScale = Math.min(0.32, Math.max(0.08, options.scale));
  const maxLogoWidth = Math.max(48, Math.round(baseWidth * clampedScale));
  const maxLogoHeight = Math.max(48, Math.round(baseHeight * clampedScale));

  const resizedLogo = await sharp(logoBuffer)
    .ensureAlpha()
    .resize({
      width: maxLogoWidth,
      height: maxLogoHeight,
      fit: "inside",
      withoutEnlargement: false,
    })
    .png()
    .toBuffer();

  const logoWithOpacity = await applyOpacityToPngBuffer(resizedLogo, options.opacity);
  const finalLogoMeta = await sharp(logoWithOpacity).metadata();
  const logoW = finalLogoMeta.width ?? maxLogoWidth;
  const logoH = finalLogoMeta.height ?? maxLogoHeight;

  const { left, top } = computeCornerOffset(
    baseWidth,
    baseHeight,
    logoW,
    logoH,
    options.position
  );

  return sharp(imageBuffer)
    .composite([{ input: logoWithOpacity, left, top, blend: "over" }])
    .jpeg({ quality: 92 })
    .toBuffer();
}

export async function applyLogoOverlayToSavedFile(
  imageUrl: string,
  logoUrl: string,
  uploadDir: string,
  options: LogoOverlayOptions
): Promise<{ applied: boolean; warning?: string }> {
  const imageFile = extractSafeLocalFilename(imageUrl);
  if (!imageFile) {
    return { applied: false, warning: "ไม่สามารถระบุไฟล์ภาพที่สร้างเพื่อแปะโลโก้ได้" };
  }

  let logoBuffer: Buffer;
  const localLogoFile = extractSafeLocalFilename(logoUrl);
  try {
    if (localLogoFile) {
      logoBuffer = await readFile(path.join(uploadDir, localLogoFile));
    } else if (logoUrl.startsWith("https://") || logoUrl.startsWith("http://")) {
      const res = await fetch(logoUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      logoBuffer = Buffer.from(await res.arrayBuffer());
    } else {
      return { applied: false, warning: "ลิงก์โลโก้ไม่รองรับการแปะลงภาพ" };
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "logo read error";
    console.warn("[LogoOverlay] Could not load workspace logo:", msg);
    return { applied: false, warning: "ไม่พบไฟล์โลโก้ของ Workspace จึงบันทึกภาพโดยไม่แปะโลโก้" };
  }

  try {
    const imagePath = path.join(uploadDir, imageFile);
    const baseBuffer = await readFile(imagePath);
    const composited = await applyLogoOverlayToBuffer(baseBuffer, logoBuffer, options);
    await writeFile(imagePath, composited);
    return { applied: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "composite error";
    console.warn("[LogoOverlay] Failed to composite logo:", msg);
    return { applied: false, warning: "แปะโลโก้ลงภาพไม่สำเร็จ จึงบันทึกภาพต้นฉบับไว้แทน" };
  }
}
