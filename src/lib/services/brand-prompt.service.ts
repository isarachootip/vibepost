import type {
  TextBrandInjectionOptions,
  WorkspaceBrandProfileDTO,
} from "@/lib/validations/brand-profile.schema";

export interface BrandFieldAvailability {
  logo: boolean;
  lineId: boolean;
  phone: boolean;
  slogan: boolean;
  contactExtras: boolean;
  brandContext: boolean;
  ctaAndHashtags: boolean;
  hasAnyTextField: boolean;
}

export function getBrandFieldAvailability(
  profile: WorkspaceBrandProfileDTO | null | undefined
): BrandFieldAvailability {
  if (!profile) {
    return {
      logo: false,
      lineId: false,
      phone: false,
      slogan: false,
      contactExtras: false,
      brandContext: false,
      ctaAndHashtags: false,
      hasAnyTextField: false,
    };
  }

  const logo = Boolean(profile.logoUrl);
  const lineId = Boolean(profile.lineId);
  const phone = Boolean(profile.phone);
  const slogan = Boolean(profile.slogan || profile.quotes.length > 0);
  const contactExtras = Boolean(
    profile.website || profile.address || profile.openingHours || profile.socialLinks
  );
  const brandContext = Boolean(
    profile.businessBio ||
      profile.sellingPoints ||
      profile.targetAudience ||
      profile.brandTone ||
      profile.forbiddenWords
  );
  const ctaAndHashtags = Boolean(
    profile.defaultCta || profile.defaultHashtags.length > 0
  );

  return {
    logo,
    lineId,
    phone,
    slogan,
    contactExtras,
    brandContext,
    ctaAndHashtags,
    hasAnyTextField:
      lineId || phone || slogan || contactExtras || brandContext || ctaAndHashtags,
  };
}

export function getDefaultTextBrandOptions(
  profile: WorkspaceBrandProfileDTO | null | undefined
): TextBrandInjectionOptions {
  const avail = getBrandFieldAvailability(profile);
  if (!profile) {
    return {
      includeLineId: false,
      includePhone: false,
      includeSlogan: false,
      includeContactExtras: false,
      includeBrandContext: false,
      includeCtaAndHashtags: false,
    };
  }

  return {
    includeLineId: avail.lineId && profile.useLineIdByDefault,
    includePhone: avail.phone && profile.usePhoneByDefault,
    includeSlogan: avail.slogan && profile.useSloganByDefault,
    includeContactExtras: avail.contactExtras && profile.useContactExtrasByDefault,
    includeBrandContext: avail.brandContext && profile.useBrandContextByDefault,
    includeCtaAndHashtags:
      avail.ctaAndHashtags && profile.useCtaAndHashtagsByDefault,
  };
}

export function buildBrandPromptSection(
  profile: WorkspaceBrandProfileDTO | null | undefined,
  options: TextBrandInjectionOptions | null | undefined
): string {
  if (!profile || !options) return "";

  const contextLines: string[] = [];
  const mandatoryLines: string[] = [];

  if (options.includeBrandContext) {
    if (profile.businessBio) {
      contextLines.push(`- Brand Overview: ${profile.businessBio}`);
    }
    if (profile.sellingPoints) {
      contextLines.push(`- Key Products / Selling Points: ${profile.sellingPoints}`);
    }
    if (profile.targetAudience) {
      contextLines.push(`- Target Audience: ${profile.targetAudience}`);
    }
    if (profile.brandTone) {
      contextLines.push(`- Preferred Brand Voice / Tone: ${profile.brandTone}`);
    }
    if (profile.forbiddenWords) {
      contextLines.push(
        `- STRICTLY FORBIDDEN words / claims (NEVER use): ${profile.forbiddenWords}`
      );
    }
  }

  if (options.includeSlogan) {
    if (profile.slogan) {
      mandatoryLines.push(`- Brand Slogan / Motto: "${profile.slogan}"`);
    }
    if (profile.quotes.length > 0) {
      const quotesJoined = profile.quotes.map((q) => `"${q}"`).join(" | ");
      mandatoryLines.push(
        `- Brand Quote Pool (pick the most fitting 1 quote naturally): ${quotesJoined}`
      );
    }
  }

  if (options.includeLineId && profile.lineId) {
    mandatoryLines.push(`- LINE ID / LINE OA (keep exact): ${profile.lineId}`);
  }

  if (options.includePhone && profile.phone) {
    mandatoryLines.push(`- Phone Number (keep exact): ${profile.phone}`);
  }

  if (options.includeContactExtras) {
    if (profile.website) {
      mandatoryLines.push(`- Website (keep exact): ${profile.website}`);
    }
    if (profile.address) {
      mandatoryLines.push(`- Address / Location: ${profile.address}`);
    }
    if (profile.openingHours) {
      mandatoryLines.push(`- Opening Hours: ${profile.openingHours}`);
    }
    if (profile.socialLinks) {
      mandatoryLines.push(`- Social Channels: ${profile.socialLinks}`);
    }
  }

  if (options.includeCtaAndHashtags) {
    if (profile.defaultCta) {
      mandatoryLines.push(`- Call-to-Action (CTA): ${profile.defaultCta}`);
    }
    if (profile.defaultHashtags.length > 0) {
      mandatoryLines.push(
        `- Required Brand Hashtags (keep exact): ${profile.defaultHashtags.join(" ")}`
      );
    }
  }

  if (contextLines.length === 0 && mandatoryLines.length === 0) {
    return "";
  }

  const sections: string[] = [
    `=== WORKSPACE BRAND PROFILE (${profile.workspaceName}) ===`,
  ];

  if (contextLines.length > 0) {
    sections.push("Brand Context & Guidelines:", ...contextLines);
  }

  if (mandatoryLines.length > 0) {
    sections.push(
      "MUST naturally incorporate the following selected brand details into EVERY generated format/caption (preserve exact phone numbers, LINE ID, URLs, and hashtags verbatim without altering any characters):",
      ...mandatoryLines
    );
  }

  return sections.join("\n");
}
