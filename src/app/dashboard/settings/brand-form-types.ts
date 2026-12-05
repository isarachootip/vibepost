import type {
  LogoPosition,
  SaveWorkspaceBrandProfileInput,
  WorkspaceBrandProfileDTO,
} from "@/lib/validations/brand-profile.schema";

export interface BrandFormState {
  logoUrl: string | null;
  logoPosition: LogoPosition;
  logoScale: number;
  logoOpacity: number;
  lineId: string;
  phone: string;
  website: string;
  address: string;
  openingHours: string;
  socialLinks: string;
  slogan: string;
  quotesText: string;
  businessBio: string;
  sellingPoints: string;
  targetAudience: string;
  brandTone: string;
  forbiddenWords: string;
  defaultCta: string;
  hashtagsText: string;
  useLogoByDefault: boolean;
  useLineIdByDefault: boolean;
  usePhoneByDefault: boolean;
  useSloganByDefault: boolean;
  useContactExtrasByDefault: boolean;
  useBrandContextByDefault: boolean;
  useCtaAndHashtagsByDefault: boolean;
}

export function toBrandFormState(profile: WorkspaceBrandProfileDTO): BrandFormState {
  return {
    logoUrl: profile.logoUrl,
    logoPosition: profile.logoPosition,
    logoScale: profile.logoScale,
    logoOpacity: profile.logoOpacity,
    lineId: profile.lineId ?? "",
    phone: profile.phone ?? "",
    website: profile.website ?? "",
    address: profile.address ?? "",
    openingHours: profile.openingHours ?? "",
    socialLinks: profile.socialLinks ?? "",
    slogan: profile.slogan ?? "",
    quotesText: profile.quotes.join("\n"),
    businessBio: profile.businessBio ?? "",
    sellingPoints: profile.sellingPoints ?? "",
    targetAudience: profile.targetAudience ?? "",
    brandTone: profile.brandTone ?? "",
    forbiddenWords: profile.forbiddenWords ?? "",
    defaultCta: profile.defaultCta ?? "",
    hashtagsText: profile.defaultHashtags.join(" "),
    useLogoByDefault: profile.useLogoByDefault,
    useLineIdByDefault: profile.useLineIdByDefault,
    usePhoneByDefault: profile.usePhoneByDefault,
    useSloganByDefault: profile.useSloganByDefault,
    useContactExtrasByDefault: profile.useContactExtrasByDefault,
    useBrandContextByDefault: profile.useBrandContextByDefault,
    useCtaAndHashtagsByDefault: profile.useCtaAndHashtagsByDefault,
  };
}

export function toBrandProfilePayload(
  form: BrandFormState
): SaveWorkspaceBrandProfileInput {
  const quotes = form.quotesText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const defaultHashtags = form.hashtagsText
    .split(/[\s,]+/)
    .map((tag) => tag.trim())
    .filter(Boolean);

  return {
    logoUrl: form.logoUrl,
    logoPosition: form.logoPosition,
    logoScale: form.logoScale,
    logoOpacity: form.logoOpacity,
    lineId: form.lineId,
    phone: form.phone,
    website: form.website,
    address: form.address,
    openingHours: form.openingHours,
    socialLinks: form.socialLinks,
    slogan: form.slogan,
    quotes,
    businessBio: form.businessBio,
    sellingPoints: form.sellingPoints,
    targetAudience: form.targetAudience,
    brandTone: form.brandTone,
    forbiddenWords: form.forbiddenWords,
    defaultCta: form.defaultCta,
    defaultHashtags,
    useLogoByDefault: form.useLogoByDefault,
    useLineIdByDefault: form.useLineIdByDefault,
    usePhoneByDefault: form.usePhoneByDefault,
    useSloganByDefault: form.useSloganByDefault,
    useContactExtrasByDefault: form.useContactExtrasByDefault,
    useBrandContextByDefault: form.useBrandContextByDefault,
    useCtaAndHashtagsByDefault: form.useCtaAndHashtagsByDefault,
  };
}
