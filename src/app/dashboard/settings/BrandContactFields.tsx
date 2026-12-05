"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export interface BrandContactValues {
  lineId: string;
  phone: string;
  website: string;
  address: string;
  openingHours: string;
  socialLinks: string;
  useLineIdByDefault: boolean;
  usePhoneByDefault: boolean;
  useContactExtrasByDefault: boolean;
}

interface BrandContactFieldsProps {
  values: BrandContactValues;
  isReadOnly: boolean;
  onChange: (patch: Partial<BrandContactValues>) => void;
}

export function BrandContactFields({
  values,
  isReadOnly,
  onChange,
}: BrandContactFieldsProps) {
  return (
    <div className="neu-pressed rounded-2xl p-4 space-y-4 border border-[var(--border)]">
      <div className="border-b border-[var(--border)] pb-2">
        <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">
          📞 ข้อมูลติดต่อ (Contact &amp; Channels)
        </h3>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          AI จะแทรกข้อมูลที่ติ๊กเลือกแบบตรงตัวทุกอักขระ ไม่ดัดแปลงเบอร์โทรหรือ LINE ID
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-xs font-bold text-foreground">LINE ID / ลิงก์ LINE OA</Label>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={values.useLineIdByDefault}
                disabled={isReadOnly}
                onChange={(e) => onChange({ useLineIdByDefault: e.target.checked })}
                className="size-3.5 accent-primary rounded cursor-pointer"
              />
              ใช้เป็นค่าเริ่มต้น
            </label>
          </div>
          <Input
            value={values.lineId}
            disabled={isReadOnly}
            onChange={(e) => onChange({ lineId: e.target.value })}
            placeholder="เช่น @steakboss หรือ https://lin.ee/xxxx"
            className="rounded-xl text-xs h-10"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-xs font-bold text-foreground">เบอร์โทรศัพท์</Label>
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={values.usePhoneByDefault}
                disabled={isReadOnly}
                onChange={(e) => onChange({ usePhoneByDefault: e.target.checked })}
                className="size-3.5 accent-primary rounded cursor-pointer"
              />
              ใช้เป็นค่าเริ่มต้น
            </label>
          </div>
          <Input
            value={values.phone}
            disabled={isReadOnly}
            onChange={(e) => onChange({ phone: e.target.value })}
            placeholder="เช่น 081-234-5678"
            className="rounded-xl text-xs h-10"
          />
        </div>
      </div>

      <div className="pt-2 border-t border-[var(--border)]/60 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-foreground">ช่องทางติดต่อเพิ่มเติม</span>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={values.useContactExtrasByDefault}
              disabled={isReadOnly}
              onChange={(e) => onChange({ useContactExtrasByDefault: e.target.checked })}
              className="size-3.5 accent-primary rounded cursor-pointer"
            />
            ใช้ช่องทางเสริมเป็นค่าเริ่มต้น
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-[11px] font-semibold text-muted-foreground">เว็บไซต์ (Website)</Label>
            <Input
              value={values.website}
              disabled={isReadOnly}
              onChange={(e) => onChange({ website: e.target.value })}
              placeholder="เช่น https://yourbrand.co.th"
              className="rounded-xl text-xs h-9"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-[11px] font-semibold text-muted-foreground">เวลาเปิด-ปิด</Label>
            <Input
              value={values.openingHours}
              disabled={isReadOnly}
              onChange={(e) => onChange({ openingHours: e.target.value })}
              placeholder="เช่น เปิดทุกวัน 10:00 - 21:00 น."
              className="rounded-xl text-xs h-9"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-[11px] font-semibold text-muted-foreground">ที่อยู่ / สาขา</Label>
            <Textarea
              value={values.address}
              disabled={isReadOnly}
              onChange={(e) => onChange({ address: e.target.value })}
              placeholder="เช่น ซอยสุขุมวิท 24 กรุงเทพฯ (มีที่จอดรถ)"
              className="rounded-xl text-xs h-16 resize-none"
            />
          </div>

          <div className="space-y-1">
            <Label className="text-[11px] font-semibold text-muted-foreground">ช่องทางโซเชียล (FB / IG / TikTok)</Label>
            <Textarea
              value={values.socialLinks}
              disabled={isReadOnly}
              onChange={(e) => onChange({ socialLinks: e.target.value })}
              placeholder="เช่น FB: Steakboss Official | IG: @steakboss.th"
              className="rounded-xl text-xs h-16 resize-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
