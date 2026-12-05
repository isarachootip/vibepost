"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export interface BrandContentValues {
  slogan: string;
  quotesText: string;
  businessBio: string;
  sellingPoints: string;
  targetAudience: string;
  brandTone: string;
  forbiddenWords: string;
  defaultCta: string;
  hashtagsText: string;
  useSloganByDefault: boolean;
  useBrandContextByDefault: boolean;
  useCtaAndHashtagsByDefault: boolean;
}

interface BrandContentFieldsProps {
  values: BrandContentValues;
  isReadOnly: boolean;
  onChange: (patch: Partial<BrandContentValues>) => void;
}

function DefaultToggle({
  label, checked, disabled, onChange,
}: {
  label: string; checked: boolean; disabled: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground cursor-pointer">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="size-3.5 accent-primary rounded cursor-pointer" />
      {label}
    </label>
  );
}

export function BrandContentFields({
  values,
  isReadOnly,
  onChange,
}: BrandContentFieldsProps) {
  return (
    <div className="space-y-4">
      <div className="neu-pressed rounded-2xl p-4 space-y-3 border border-[var(--border)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2">
          <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
            💬 คำคม / สโลแกนประจำแบรนด์ (Slogan &amp; Quotes)
          </h3>
          <DefaultToggle
            label="ใช้คำคม/สโลแกนเป็นค่าเริ่มต้น"
            checked={values.useSloganByDefault}
            disabled={isReadOnly}
            onChange={(v) => onChange({ useSloganByDefault: v })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold text-muted-foreground">สโลแกนหลัก (Main Slogan)</Label>
          <Input
            value={values.slogan}
            disabled={isReadOnly}
            onChange={(e) => onChange({ slogan: e.target.value })}
            placeholder="เช่น เนื้อนุ่มระดับพรีเมียม เสิร์ฟร้อนทุกจาน"
            className="rounded-xl text-xs h-10"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold text-muted-foreground">
            คลังคำคมเพิ่มเติม (ใส่แยกบรรทัดละ 1 คำคม — AI จะเลือกคำคมที่เข้ากับโพสต์)
          </Label>
          <Textarea
            value={values.quotesText}
            disabled={isReadOnly}
            onChange={(e) => onChange({ quotesText: e.target.value })}
            placeholder={"ความสุขเริ่มต้นจากอาหารดีๆ สักมื้อ\nคุณภาพที่เราตั้งใจเลือกเพื่อคุณทุกวัน"}
            className="rounded-xl text-xs h-20 resize-none leading-relaxed"
          />
        </div>
      </div>

      <div className="neu-pressed rounded-2xl p-4 space-y-3 border border-[var(--border)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2">
          <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
            🧠 บริบทแบรนด์สำหรับ AI (Brand Knowledge &amp; Guardrails)
          </h3>
          <DefaultToggle
            label="ใช้บริบทแบรนด์เป็นค่าเริ่มต้น"
            checked={values.useBrandContextByDefault}
            disabled={isReadOnly}
            onChange={(v) => onChange({ useBrandContextByDefault: v })}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-[11px] font-semibold text-muted-foreground">รายละเอียดธุรกิจ / เรื่องราวแบรนด์</Label>
          <Textarea
            value={values.businessBio}
            disabled={isReadOnly}
            onChange={(e) => onChange({ businessBio: e.target.value })}
            placeholder="อธิบายว่าธุรกิจทำอะไร มีเอกลักษณ์อย่างไร เพื่อช่วยให้ AI เขียนตรงแบรนด์มากขึ้น"
            className="rounded-xl text-xs h-16 resize-none"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-[11px] font-semibold text-muted-foreground">สินค้าหลัก / จุดขายเด่น (USP)</Label>
            <Textarea
              value={values.sellingPoints}
              disabled={isReadOnly}
              onChange={(e) => onChange({ sellingPoints: e.target.value })}
              placeholder="เช่น วัตถุดิบนำเข้า, ส่งด่วนใน 1 ชม., รับประกันความพึงพอใจ"
              className="rounded-xl text-xs h-16 resize-none"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] font-semibold text-muted-foreground">กลุ่มเป้าหมาย (Target Audience)</Label>
            <Textarea
              value={values.targetAudience}
              disabled={isReadOnly}
              onChange={(e) => onChange({ targetAudience: e.target.value })}
              placeholder="เช่น วัยทำงานอายุ 25-45 ปี, ครอบครัวสายอาหาร"
              className="rounded-xl text-xs h-16 resize-none"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-[11px] font-semibold text-muted-foreground">โทนเสียงประจำแบรนด์ (Brand Voice)</Label>
            <Input
              value={values.brandTone}
              disabled={isReadOnly}
              onChange={(e) => onChange({ brandTone: e.target.value })}
              placeholder="เช่น อบอุ่น เป็นกันเอง แต่ดูมืออาชีพ"
              className="rounded-xl text-xs h-9"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] font-semibold text-muted-foreground">คำต้องห้าม / ข้อควรระวัง (Forbidden)</Label>
            <Input
              value={values.forbiddenWords}
              disabled={isReadOnly}
              onChange={(e) => onChange({ forbiddenWords: e.target.value })}
              placeholder="เช่น ห้ามใช้คำว่า ราคาถูกที่สุด, การันตี 100%"
              className="rounded-xl text-xs h-9"
            />
          </div>
        </div>
      </div>

      <div className="neu-pressed rounded-2xl p-4 space-y-3 border border-[var(--border)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2">
          <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
            🏷️ ข้อความปิดท้าย (CTA) &amp; แฮชแท็กประจำแบรนด์
          </h3>
          <DefaultToggle
            label="ใช้ CTA & แฮชแท็กเป็นค่าเริ่มต้น"
            checked={values.useCtaAndHashtagsByDefault}
            disabled={isReadOnly}
            onChange={(v) => onChange({ useCtaAndHashtagsByDefault: v })}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-[11px] font-semibold text-muted-foreground">ข้อความ Call-to-Action ปิดท้าย</Label>
            <Input
              value={values.defaultCta}
              disabled={isReadOnly}
              onChange={(e) => onChange({ defaultCta: e.target.value })}
              placeholder="เช่น ทักแชทสั่งเลยวันนี้ พร้อมส่งทั่วประเทศ!"
              className="rounded-xl text-xs h-9"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] font-semibold text-muted-foreground">
              แฮชแท็กประจำแบรนด์ (คั่นด้วยช่องว่างหรือเครื่องหมายจุลภาค)
            </Label>
            <Input
              value={values.hashtagsText}
              disabled={isReadOnly}
              onChange={(e) => onChange({ hashtagsText: e.target.value })}
              placeholder="เช่น #Steakboss #สเต๊กพรีเมียม #อร่อยบอกต่อ"
              className="rounded-xl text-xs h-9"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
