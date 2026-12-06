"use client";

import React from "react";
import { Label } from "@/components/ui/label";
import type {
  VeoAspectRatio,
  VeoDurationSeconds,
  VideoResolution,
} from "@/lib/validations/veo-video.schema";
import {
  estimateGeminiVideoCostThb,
  estimateGeminiVideoCostUsd,
} from "@/lib/services/veo-pricing.service";

interface VeoVideoSettingsBarProps {
  resolution: VideoResolution;
  aspectRatio: VeoAspectRatio;
  durationSeconds: VeoDurationSeconds;
  onResolutionChange: (v: VideoResolution) => void;
  onAspectRatioChange: (v: VeoAspectRatio) => void;
  onDurationChange: (v: VeoDurationSeconds) => void;
}

export function VeoVideoSettingsBar({
  resolution,
  aspectRatio,
  durationSeconds,
  onResolutionChange,
  onAspectRatioChange,
  onDurationChange,
}: VeoVideoSettingsBarProps) {
  const estUsd = estimateGeminiVideoCostUsd(resolution, durationSeconds);
  const estThb = estimateGeminiVideoCostThb(estUsd);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <Label className="text-[11px] font-bold text-muted-foreground block mb-1">
            ความละเอียด (Resolution)
          </Label>
          <select
            value={resolution}
            onChange={(e) => onResolutionChange(e.target.value as VideoResolution)}
            className="w-full h-10 px-3 rounded-xl text-xs font-bold bg-[var(--surface-elevated)] border border-border/70 text-foreground"
          >
            <option value="360p">⚡ 360p (Draft / ประหยัด)</option>
            <option value="720p">🎬 720p HD (แนะนำ)</option>
            <option value="1080p">✨ 1080p Full HD (คมชัดสูง)</option>
          </select>
        </div>

        <div>
          <Label className="text-[11px] font-bold text-muted-foreground block mb-1">
            สัดส่วนวิดีโอ
          </Label>
          <select
            value={aspectRatio}
            onChange={(e) => onAspectRatioChange(e.target.value as VeoAspectRatio)}
            className="w-full h-10 px-3 rounded-xl text-xs font-bold bg-[var(--surface-elevated)] border border-border/70 text-foreground"
          >
            <option value="9:16">📱 9:16 (Reels / TikTok / Shorts)</option>
            <option value="16:9">🖥️ 16:9 (YouTube / Facebook)</option>
          </select>
        </div>

        <div>
          <Label className="text-[11px] font-bold text-muted-foreground block mb-1">
            ความยาวคลิป
          </Label>
          <select
            value={durationSeconds}
            onChange={(e) => onDurationChange(Number(e.target.value) as VeoDurationSeconds)}
            className="w-full h-10 px-3 rounded-xl text-xs font-bold bg-[var(--surface-elevated)] border border-border/70 text-foreground"
          >
            <option value={5}>5 วินาที</option>
            <option value={8}>8 วินาที (แนะนำ)</option>
            <option value={10}>10 วินาที</option>
            <option value={15}>15 วินาที (ยาวสุด)</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--surface-recessed)] border border-border/60 text-[11px]">
        <span className="font-semibold text-muted-foreground">
          โมเดล: <strong className="text-foreground">Gemini Omni 1.2 Flash</strong> (หักค่า API จาก Gemini Key ของ Workspace)
        </span>
        <span className="font-bold text-primary">
          ประมาณ ~${estUsd.toFixed(2)} USD (≈ {estThb.toFixed(1)} บาท)
        </span>
      </div>
    </div>
  );
}
