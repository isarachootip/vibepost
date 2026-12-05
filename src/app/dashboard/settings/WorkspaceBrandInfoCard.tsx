"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { saveWorkspaceBrandProfileAction } from "@/lib/actions/brand-profile.actions";
import type { WorkspaceBrandProfileDTO } from "@/lib/validations/brand-profile.schema";
import {
  type BrandFormState,
  toBrandFormState,
  toBrandProfilePayload,
} from "./brand-form-types";
import { BrandLogoUploader } from "./BrandLogoUploader";
import { BrandContactFields } from "./BrandContactFields";
import { BrandContentFields } from "./BrandContentFields";
import { Building2, Check, Loader2, Save } from "lucide-react";

interface WorkspaceBrandInfoCardProps {
  initialProfile: WorkspaceBrandProfileDTO;
  isReadOnly: boolean;
}

export function WorkspaceBrandInfoCard({
  initialProfile,
  isReadOnly,
}: WorkspaceBrandInfoCardProps) {
  const router = useRouter();
  const [form, setForm] = useState<BrandFormState>(() =>
    toBrandFormState(initialProfile)
  );
  const [isPending, startTransition] = useTransition();
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState("");

  const patchForm = (patch: Partial<BrandFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setSavedNotice(false);
  };

  const handleSave = () => {
    setError("");
    setSavedNotice(false);
    startTransition(async () => {
      const res = await saveWorkspaceBrandProfileAction(toBrandProfilePayload(form));
      if (res.success && res.profile) {
        setForm(toBrandFormState(res.profile));
        setSavedNotice(true);
        router.refresh();
      } else {
        setError(res.error ?? "ไม่สามารถบันทึกข้อมูลแบรนด์ได้");
      }
    });
  };

  return (
    <section
      id="brand-info"
      className="neu-raised rounded-3xl border border-[var(--border)] p-6 space-y-5 scroll-mt-6"
    >
      <div>
        <h2 className="font-display text-base text-foreground flex items-center gap-2">
          <Building2 className="w-4 h-4 text-primary" />
          ข้อมูลแบรนด์ &amp; Workspace Info (สำหรับสร้าง Content อัตโนมัติ)
        </h2>
        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
          กำหนดโลโก้, LINE ID, เบอร์โทร, คำคม/สโลแกน และบริบทธุรกิจของ{" "}
          <strong className="text-foreground">{initialProfile.workspaceName}</strong>{" "}
          เพื่อให้นำไปใช้ได้ทันทีเมื่อติ๊กเลือกในหน้า AI Studio, AI Caption และ AI Publisher
        </p>
      </div>

      <BrandLogoUploader
        logoUrl={form.logoUrl}
        logoPosition={form.logoPosition}
        logoScale={form.logoScale}
        logoOpacity={form.logoOpacity}
        useLogoByDefault={form.useLogoByDefault}
        isReadOnly={isReadOnly}
        onChange={patchForm}
      />

      <BrandContactFields values={form} isReadOnly={isReadOnly} onChange={patchForm} />

      <BrandContentFields values={form} isReadOnly={isReadOnly} onChange={patchForm} />

      {error && (
        <div className="p-3 bg-destructive/12 border border-destructive/30 text-destructive rounded-xl text-xs font-semibold">
          ⚠️ {error}
        </div>
      )}

      {savedNotice && (
        <div className="p-3 bg-emerald-500/12 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 rounded-xl text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          บันทึกข้อมูล Workspace Brand Info เรียบร้อยแล้ว! พร้อมใช้งานในการสร้าง Content
        </div>
      )}

      {!isReadOnly && (
        <div className="flex justify-end pt-1">
          <Button
            type="button"
            variant="tactile"
            disabled={isPending}
            onClick={handleSave}
            className="h-11 px-6 rounded-xl text-xs font-bold inline-flex items-center gap-2"
          >
            {isPending ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> กำลังบันทึก...</>
            ) : (
              <><Save className="w-4 h-4" /> บันทึกข้อมูล Workspace Info</>
            )}
          </Button>
        </div>
      )}
    </section>
  );
}
