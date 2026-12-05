"use client";

import React from "react";
import Link from "next/link";
import type {
  LogoPosition,
  WorkspaceBrandProfileDTO,
} from "@/lib/validations/brand-profile.schema";
import { Image as ImageIcon, Settings2 } from "lucide-react";

const CORNERS: Array<{ id: LogoPosition; label: string }> = [
  { id: "top-left", label: "↖ บนซ้าย" },
  { id: "top-right", label: "↗ บนขวา" },
  { id: "bottom-left", label: "↙ ล่างซ้าย" },
  { id: "bottom-right", label: "↘ ล่างขวา" },
];

interface ImageLogoOverlayPickerProps {
  profile: WorkspaceBrandProfileDTO | null;
  includeLogo: boolean;
  logoPosition: LogoPosition;
  onToggleInclude: (checked: boolean) => void;
  onChangePosition: (pos: LogoPosition) => void;
}

export function ImageLogoOverlayPicker({
  profile,
  includeLogo,
  logoPosition,
  onToggleInclude,
  onChangePosition,
}: ImageLogoOverlayPickerProps) {
  const hasLogo = Boolean(profile?.logoUrl);

  return (
    <div className="neu-pressed rounded-2xl border border-border/60 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label
          className={`inline-flex items-center gap-2 text-xs font-bold select-none ${
            hasLogo ? "text-foreground cursor-pointer" : "text-muted-foreground opacity-60 cursor-not-allowed"
          }`}
        >
          <input
            type="checkbox"
            checked={hasLogo && includeLogo}
            disabled={!hasLogo}
            onChange={(e) => onToggleInclude(e.target.checked)}
            className="size-4 accent-primary rounded cursor-pointer disabled:cursor-not-allowed"
          />
          <ImageIcon className="w-3.5 h-3.5 text-primary shrink-0" />
          <span>แปะ Logo ของ Workspace ลงบนภาพ</span>
        </label>

        <Link
          href="/dashboard/settings#brand-info"
          className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground hover:text-primary"
        >
          <Settings2 className="w-3 h-3" /> ตั้งค่า
        </Link>
      </div>

      {hasLogo && profile?.logoUrl ? (
        includeLogo && (
          <div className="flex items-center gap-3 pt-1">
            <div className="size-10 rounded-xl neu-raised border border-border/60 flex items-center justify-center overflow-hidden bg-[var(--surface-recessed)] shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={profile.logoUrl}
                alt="Workspace Logo"
                className="w-full h-full object-contain p-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-1 flex-1">
              {CORNERS.map((corner) => (
                <button
                  key={corner.id}
                  type="button"
                  onClick={() => onChangePosition(corner.id)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                    logoPosition === corner.id
                      ? "neu-tint-primary border-primary/40"
                      : "neu-raised border-border/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {corner.label}
                </button>
              ))}
            </div>
          </div>
        )
      ) : (
        <p className="text-[11px] text-muted-foreground">
          ยังไม่ได้อัปโหลดโลโก้ —{" "}
          <Link
            href="/dashboard/settings#brand-info"
            className="text-primary font-bold hover:underline"
          >
            อัปโหลดที่หน้า Settings
          </Link>
        </p>
      )}
    </div>
  );
}
