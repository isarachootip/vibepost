-- CreateTable
CREATE TABLE "WorkspaceBrandProfile" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "logoUrl" TEXT,
    "logoPosition" TEXT NOT NULL DEFAULT 'bottom-right',
    "logoScale" DOUBLE PRECISION NOT NULL DEFAULT 0.16,
    "logoOpacity" DOUBLE PRECISION NOT NULL DEFAULT 0.92,
    "lineId" TEXT,
    "phone" TEXT,
    "website" TEXT,
    "address" TEXT,
    "openingHours" TEXT,
    "socialLinks" TEXT,
    "slogan" TEXT,
    "quotes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "businessBio" TEXT,
    "sellingPoints" TEXT,
    "targetAudience" TEXT,
    "brandTone" TEXT,
    "defaultCta" TEXT,
    "defaultHashtags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "forbiddenWords" TEXT,
    "useLogoByDefault" BOOLEAN NOT NULL DEFAULT true,
    "useLineIdByDefault" BOOLEAN NOT NULL DEFAULT true,
    "usePhoneByDefault" BOOLEAN NOT NULL DEFAULT true,
    "useSloganByDefault" BOOLEAN NOT NULL DEFAULT true,
    "useContactExtrasByDefault" BOOLEAN NOT NULL DEFAULT false,
    "useBrandContextByDefault" BOOLEAN NOT NULL DEFAULT true,
    "useCtaAndHashtagsByDefault" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkspaceBrandProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WorkspaceBrandProfile_workspaceId_key" ON "WorkspaceBrandProfile"("workspaceId");

-- AddForeignKey
ALTER TABLE "WorkspaceBrandProfile" ADD CONSTRAINT "WorkspaceBrandProfile_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;
