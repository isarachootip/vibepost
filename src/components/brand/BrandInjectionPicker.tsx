"use client";

import React from "react";
import Link from "next/link";
import { getBrandFieldAvailability } from "@/lib/services/brand-prompt.service";
import type {
  TextBrandInjectionOptions,
  WorkspaceBrandProfileDTO,
} from "@/lib/validations/brand-profile.schema";
import { Building2, Settings2 } from "lucide-react";

interface BrandInjectionPickerProps {
  profile: WorkspaceBrandProfileDTO | null;
  options: TextBrandInjectionOptions;
  onChange: (next: TextBrandInjectionOptions) => void;
  compact?: boolean;
}

interface ToggleItem {
  key: keyof TextBrandInjectionOptions;
  label: string;
  available: boolean;
  hint?: string;
}

export function BrandInjectionPicker({
  profile,
  options,
  onChange,
  compact = false,
}: BrandInjectionPickerProps) {
  const avail = getBrandFieldAvailability(profile);

  const items: ToggleItem[] = [
    {
      key: "includeLineId",
      label: "LINE ID",
      available: avail.lineId,
      hint: profile?.lineId ?? undefined,
    },
    {
      key: "includePhone",
      label: "เบอร์โทร",
      available: avail.phone,
      hint: profile?.phone ?? undefined,
    },
    {
      key: "includeSlogan",
      label: "คำคม / สโลแกน",
      available: avail.slogan,
      hint: profile?.slogan ?? profile?.quotes[0] ?? undefined,
    },
    {
      key: "includeContactExtras",
      label: "ช่องทางติดต่อเสริม",
      available: avail.contactExtras,
      hint: profile?.website ?? profile?.address ?? profile?.openingHours ?? undefined,
    },
    {
      key: "includeBrandContext",
      label: "บริบทแบรนด์ & โทนเสียง",
      available: avail.brandContext,
      hint: profile?.brandTone ?? profile?.sellingPoints ?? undefined,
    },
    {
      key: "includeCtaAndHashtags",
      label: "CTA & แฮชแท็ก",
      available: avail.ctaAndHashtags,
      hint:
        profile?.defaultHashtags.slice(0, 2).join(" ") ||
        profile?.defaultCta ||
        undefined,
    },
  ];

  const availableKeys = items.filter((item) => item.available).map((item) => item.key);
  const allAvailableChecked =
    availableKeys.length > 0 && availableKeys.every((k) => options[k]);

  const handleToggleAll = () => {
    const nextVal = !allAvailableChecked;
    const next: TextBrandInjectionOptions = { ...options };
    for (const key of availableKeys) {
      next[key] = nextVal;
    }
    onChange(next);
  };

  return (
    <div
      className={`neu-pressed rounded-2xl border border-border/60 ${
        compact ? "p-3 space-y-2" : "p-3.5 space-y-2.5"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
          <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
          <span>ข้อมูล Workspace ที่ให้นำไปใช้ในเนื้อหา</span>
        </div>
        <div className="flex items-center gap-2.5">
          {availableKeys.length > 1 && (
            <button
              type="button"
              onClick={handleToggleAll}
              className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
            >
              {allAvailableChecked ? "ยกเลิกทั้งหมด" : "เลือกทั้งหมด"}
            </button>
          )}
          <Link
            href="/dashboard/settings#brand-info"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <Settings2 className="w-3 h-3" /> ตั้งค่าข้อมูล
          </Link>
        </div>
      </div>

      {!avail.hasAnyTextField ? (
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          ยังไม่ได้ตั้งค่าข้อมูลแบรนด์ของ Workspace นี้ (LINE ID, เบอร์โทร, คำคม, บริบทธุรกิจ) —{" "}
          <Link
            href="/dashboard/settings#brand-info"
            className="text-primary font-bold hover:underline"
          >
            ไปตั้งค่าที่หน้า Settings
          </Link>
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {items.map((item) => {
            const checked = item.available && options[item.key];
            return (
              <label
                key={item.key}
                title={item.available ? item.hint : "ยังไม่ได้ตั้งค่าใน Settings"}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition-all select-none ${
                  !item.available
                    ? "opacity-45 border-border/40 text-muted-foreground cursor-not-allowed"
                    : checked
                      ? "neu-tint-primary border-primary/40 text-primary-ink cursor-pointer"
                      : "neu-raised border-border/60 text-muted-foreground hover:text-foreground cursor-pointer"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!item.available}
                  onChange={(e) =>
                    onChange({ ...options, [item.key]: e.target.checked })
                  }
                  className="size-3.5 accent-primary rounded cursor-pointer disabled:cursor-not-allowed"
                />
                <span>{item.label}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
