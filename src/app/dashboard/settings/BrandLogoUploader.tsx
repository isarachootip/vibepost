"use client";

import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { LogoPosition } from "@/lib/validations/brand-profile.schema";
import { Image as ImageIcon, Loader2, Trash2, Upload } from "lucide-react";

const POSITION_OPTIONS: Array<{ id: LogoPosition; label: string }> = [
  { id: "top-left", label: "↖ บนซ้าย" },
  { id: "top-right", label: "↗ บนขวา" },
  { id: "bottom-left", label: "↙ ล่างซ้าย" },
  { id: "bottom-right", label: "↘ ล่างขวา" },
];

interface BrandLogoUploaderProps {
  logoUrl: string | null;
  logoPosition: LogoPosition;
  logoScale: number;
  logoOpacity: number;
  useLogoByDefault: boolean;
  isReadOnly: boolean;
  onChange: (patch: Partial<Pick<
    BrandLogoUploaderProps,
    "logoUrl" | "logoPosition" | "logoScale" | "logoOpacity" | "useLogoByDefault"
  >>) => void;
}

export function BrandLogoUploader({
  logoUrl,
  logoPosition,
  logoScale,
  logoOpacity,
  useLogoByDefault,
  isReadOnly,
  onChange,
}: BrandLogoUploaderProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
      setUploadError("รองรับเฉพาะไฟล์รูปภาพ PNG, JPG, WEBP หรือ GIF (แนะนำ PNG พื้นหลังโปร่งใส)");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("ขนาดไฟล์โลโก้ต้องไม่เกิน 10MB");
      return;
    }

    setUploading(true);
    setUploadError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error ?? "อัปโหลดโลโก้ไม่สำเร็จ");
      onChange({ logoUrl: data.url });
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : "อัปโหลดโลโก้ไม่สำเร็จ");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="neu-pressed rounded-2xl p-4 space-y-4 border border-[var(--border)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Label className="text-xs font-bold text-foreground block">
            🖼️ โลโก้ Workspace (Brand Logo)
          </Label>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            แนะนำ PNG พื้นหลังโปร่งใส — ใช้แปะลงมุมภาพที่ AI สร้างและแสดงในเมนูเลือก Workspace
          </p>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer select-none">
          <input
            type="checkbox"
            checked={useLogoByDefault}
            disabled={isReadOnly}
            onChange={(e) => onChange({ useLogoByDefault: e.target.checked })}
            className="size-4 accent-primary rounded cursor-pointer"
          />
          ติ๊กแปะ Logo เป็นค่าเริ่มต้น
        </label>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="size-20 rounded-2xl neu-raised border border-[var(--border)] flex items-center justify-center overflow-hidden bg-[var(--surface-recessed)] shrink-0">
          {logoUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={logoUrl} alt="Workspace Logo" className="w-full h-full object-contain p-1.5" />
          ) : (
            <ImageIcon className="w-7 h-7 text-muted-foreground/50" />
          )}
        </div>

        <div className="flex-1 space-y-2.5 w-full">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
              disabled={isReadOnly || uploading}
            />
            <Button
              type="button"
              variant="neu"
              disabled={isReadOnly || uploading}
              onClick={() => fileRef.current?.click()}
              className="h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
            >
              {uploading ? (
                <><Loader2 className="w-3.5 h-3.5 animate-spin" /> กำลังอัปโหลด...</>
              ) : (
                <><Upload className="w-3.5 h-3.5 text-primary" /> {logoUrl ? "เปลี่ยนโลโก้" : "อัปโหลดโลโก้"}</>
              )}
            </Button>
            {logoUrl && !isReadOnly && (
              <Button
                type="button"
                variant="neu"
                onClick={() => onChange({ logoUrl: null })}
                className="h-9 px-3 rounded-xl text-xs font-bold text-destructive inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> ลบโลโก้
              </Button>
            )}
          </div>

          {uploadError && <p className="text-[11px] text-destructive font-semibold">⚠️ {uploadError}</p>}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            <div>
              <Label className="text-[11px] font-bold text-muted-foreground block mb-1.5">
                ตำแหน่งแปะบนภาพ AI
              </Label>
              <div className="grid grid-cols-2 gap-1.5">
                {POSITION_OPTIONS.map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    disabled={isReadOnly}
                    onClick={() => onChange({ logoPosition: pos.id })}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border transition-all ${
                      logoPosition === pos.id
                        ? "neu-tint-primary border-primary/40"
                        : "neu-raised border-[var(--border)] text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-[11px] font-bold text-muted-foreground block mb-1.5">
                ขนาดโลโก้ ({Math.round(logoScale * 100)}% ของความกว้างภาพ)
              </Label>
              <input
                type="range"
                min={8}
                max={32}
                step={1}
                disabled={isReadOnly}
                value={Math.round(logoScale * 100)}
                onChange={(e) => onChange({ logoScale: Number(e.target.value) / 100 })}
                className="w-full accent-primary cursor-pointer"
              />
            </div>

            <div>
              <Label className="text-[11px] font-bold text-muted-foreground block mb-1.5">
                ความชัดเจน ({Math.round(logoOpacity * 100)}%)
              </Label>
              <input
                type="range"
                min={30}
                max={100}
                step={5}
                disabled={isReadOnly}
                value={Math.round(logoOpacity * 100)}
                onChange={(e) => onChange({ logoOpacity: Number(e.target.value) / 100 })}
                className="w-full accent-primary cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
