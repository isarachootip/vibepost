import { z } from "zod";

export const logoPositionSchema = z.enum([
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
]);

export type LogoPosition = z.infer<typeof logoPositionSchema>;

const optionalTrimmedString = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `ข้อความต้องไม่เกิน ${max} ตัวอักษร`)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null));

const optionalUrlOrApiFileSchema = z
  .string()
  .trim()
  .max(1000, "URL โลโก้ยาวเกินไป")
  .optional()
  .nullable()
  .transform((val) => (val && val.length > 0 ? val : null))
  .refine(
    (val) =>
      val === null ||
      val.startsWith("/api/files/") ||
      val.startsWith("https://") ||
      val.startsWith("http://"),
    "URL โลโก้ต้องขึ้นต้นด้วย http://, https:// หรือ /api/files/"
  );

export const saveWorkspaceBrandProfileSchema = z.object({
  logoUrl: optionalUrlOrApiFileSchema,
  logoPosition: logoPositionSchema.default("bottom-right"),
  logoScale: z.coerce
    .number()
    .min(0.08, "ขนาดโลโก้ต้องอย่างน้อย 8%")
    .max(0.32, "ขนาดโลโก้ต้องไม่เกิน 32%")
    .default(0.16),
  logoOpacity: z.coerce
    .number()
    .min(0.3, "ความทึบแสงต้องอย่างน้อย 30%")
    .max(1, "ความทึบแสงต้องไม่เกิน 100%")
    .default(0.92),
  lineId: optionalTrimmedString(150),
  phone: optionalTrimmedString(80),
  website: optionalTrimmedString(300),
  address: optionalTrimmedString(500),
  openingHours: optionalTrimmedString(200),
  socialLinks: optionalTrimmedString(500),
  slogan: optionalTrimmedString(300),
  quotes: z
    .array(z.string().trim().max(300))
    .max(20, "เพิ่มคำคมได้สูงสุด 20 รายการ")
    .default([])
    .transform((items) => items.filter((item) => item.length > 0)),
  businessBio: optionalTrimmedString(1500),
  sellingPoints: optionalTrimmedString(1000),
  targetAudience: optionalTrimmedString(500),
  brandTone: optionalTrimmedString(200),
  defaultCta: optionalTrimmedString(300),
  defaultHashtags: z
    .array(z.string().trim().max(80))
    .max(30, "เพิ่มแฮชแท็กได้สูงสุด 30 รายการ")
    .default([])
    .transform((items) =>
      items
        .map((tag) => tag.replace(/\s+/g, ""))
        .filter((tag) => tag.length > 0)
        .map((tag) => (tag.startsWith("#") ? tag : `#${tag}`))
    ),
  forbiddenWords: optionalTrimmedString(500),
  useLogoByDefault: z.boolean().default(true),
  useLineIdByDefault: z.boolean().default(true),
  usePhoneByDefault: z.boolean().default(true),
  useSloganByDefault: z.boolean().default(true),
  useContactExtrasByDefault: z.boolean().default(false),
  useBrandContextByDefault: z.boolean().default(true),
  useCtaAndHashtagsByDefault: z.boolean().default(true),
});

export type SaveWorkspaceBrandProfileInput = z.input<
  typeof saveWorkspaceBrandProfileSchema
>;
export type WorkspaceBrandProfileData = z.infer<
  typeof saveWorkspaceBrandProfileSchema
>;

export const textBrandInjectionOptionsSchema = z.object({
  includeLineId: z.boolean().default(false),
  includePhone: z.boolean().default(false),
  includeSlogan: z.boolean().default(false),
  includeContactExtras: z.boolean().default(false),
  includeBrandContext: z.boolean().default(false),
  includeCtaAndHashtags: z.boolean().default(false),
});

export type TextBrandInjectionOptions = z.infer<
  typeof textBrandInjectionOptionsSchema
>;

export const imageBrandInjectionOptionsSchema = z.object({
  includeLogo: z.boolean().default(false),
  logoPosition: logoPositionSchema.optional(),
});

export type ImageBrandInjectionOptions = z.infer<
  typeof imageBrandInjectionOptionsSchema
>;

export interface WorkspaceBrandProfileDTO extends WorkspaceBrandProfileData {
  workspaceName: string;
}

export function createEmptyBrandProfile(
  workspaceName: string
): WorkspaceBrandProfileDTO {
  return {
    workspaceName,
    logoUrl: null,
    logoPosition: "bottom-right",
    logoScale: 0.16,
    logoOpacity: 0.92,
    lineId: null,
    phone: null,
    website: null,
    address: null,
    openingHours: null,
    socialLinks: null,
    slogan: null,
    quotes: [],
    businessBio: null,
    sellingPoints: null,
    targetAudience: null,
    brandTone: null,
    defaultCta: null,
    defaultHashtags: [],
    forbiddenWords: null,
    useLogoByDefault: true,
    useLineIdByDefault: true,
    usePhoneByDefault: true,
    useSloganByDefault: true,
    useContactExtrasByDefault: false,
    useBrandContextByDefault: true,
    useCtaAndHashtagsByDefault: true,
  };
}
