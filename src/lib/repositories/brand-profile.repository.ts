import { prisma } from "@/lib/prisma";
import {
  createEmptyBrandProfile,
  logoPositionSchema,
  type WorkspaceBrandProfileDTO,
  type WorkspaceBrandProfileData,
} from "@/lib/validations/brand-profile.schema";
import type { WorkspaceBrandProfile } from "@prisma/client";

export function mapBrandProfileToDTO(
  workspaceName: string,
  row: WorkspaceBrandProfile | null | undefined
): WorkspaceBrandProfileDTO {
  if (!row) {
    return createEmptyBrandProfile(workspaceName);
  }

  const parsedPos = logoPositionSchema.safeParse(row.logoPosition);
  return {
    workspaceName,
    logoUrl: row.logoUrl ?? null,
    logoPosition: parsedPos.success ? parsedPos.data : "bottom-right",
    logoScale: row.logoScale,
    logoOpacity: row.logoOpacity,
    lineId: row.lineId ?? null,
    phone: row.phone ?? null,
    website: row.website ?? null,
    address: row.address ?? null,
    openingHours: row.openingHours ?? null,
    socialLinks: row.socialLinks ?? null,
    slogan: row.slogan ?? null,
    quotes: row.quotes ?? [],
    businessBio: row.businessBio ?? null,
    sellingPoints: row.sellingPoints ?? null,
    targetAudience: row.targetAudience ?? null,
    brandTone: row.brandTone ?? null,
    defaultCta: row.defaultCta ?? null,
    defaultHashtags: row.defaultHashtags ?? [],
    forbiddenWords: row.forbiddenWords ?? null,
    useLogoByDefault: row.useLogoByDefault,
    useLineIdByDefault: row.useLineIdByDefault,
    usePhoneByDefault: row.usePhoneByDefault,
    useSloganByDefault: row.useSloganByDefault,
    useContactExtrasByDefault: row.useContactExtrasByDefault,
    useBrandContextByDefault: row.useBrandContextByDefault,
    useCtaAndHashtagsByDefault: row.useCtaAndHashtagsByDefault,
  };
}

export async function findWorkspaceBrandProfile(
  workspaceId: string,
  workspaceName: string
): Promise<WorkspaceBrandProfileDTO> {
  const row = await prisma.workspaceBrandProfile.findUnique({
    where: { workspaceId },
  });
  return mapBrandProfileToDTO(workspaceName, row);
}

export async function upsertWorkspaceBrandProfile(
  workspaceId: string,
  workspaceName: string,
  data: WorkspaceBrandProfileData
): Promise<WorkspaceBrandProfileDTO> {
  const saved = await prisma.workspaceBrandProfile.upsert({
    where: { workspaceId },
    create: {
      workspaceId,
      ...data,
    },
    update: {
      ...data,
    },
  });
  return mapBrandProfileToDTO(workspaceName, saved);
}
