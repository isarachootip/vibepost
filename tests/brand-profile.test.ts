import assert from "node:assert/strict";
import sharp from "sharp";
import {
  createEmptyBrandProfile,
  saveWorkspaceBrandProfileSchema,
  type WorkspaceBrandProfileDTO,
} from "../src/lib/validations/brand-profile.schema";
import {
  buildBrandPromptSection,
  getDefaultTextBrandOptions,
  getBrandFieldAvailability,
} from "../src/lib/services/brand-prompt.service";
import {
  applyLogoOverlayToBuffer,
  extractSafeLocalFilename,
} from "../src/lib/services/logo-overlay.service";

const FULL_PROFILE: WorkspaceBrandProfileDTO = {
  workspaceName: "Steakboss",
  logoUrl: "https://vibepost.online/api/files/logo-steakboss.png",
  logoPosition: "bottom-right",
  logoScale: 0.18,
  logoOpacity: 0.9,
  lineId: "@steakboss",
  phone: "081-234-5678",
  website: "https://steakboss.co.th",
  address: "สุขุมวิท 24 กรุงเทพฯ",
  openingHours: "11:00 - 22:00 น. ทุกวัน",
  socialLinks: "FB: SteakbossTH | IG: @steakboss.th",
  slogan: "เนื้อนุ่มระดับพรีเมียม เสิร์ฟร้อนทุกจาน",
  quotes: ["ความสุขเริ่มต้นจากสเต๊กดีๆ สักจาน", "กัดคำไหนก็ฟิน เนื้อคัดเกรดพรีเมียม"],
  businessBio: "ร้านสเต๊กเฮาส์โฮมเมดสไตล์นิวยอร์ก ใช้เนื้อวัวพรีเมียมดรายเอจ",
  sellingPoints: "เนื้อ Dry-Aged 45 วัน, ซอสสูตรลับ, ราคาจับต้องได้",
  targetAudience: "คนทำงานและครอบครัวที่ชอบทานสเต๊กคุณภาพ",
  brandTone: "อบอุ่น เป็นกันเอง แต่ดูพรีเมียม",
  defaultCta: "จองโต๊ะหรือสั่งเดลิเวอรีทักแชทได้เลยวันนี้!",
  defaultHashtags: ["#Steakboss", "#สเต๊กพรีเมียม", "#ของอร่อยสุขุมวิท"],
  forbiddenWords: "ราคาถูกมาก, เกรดธรรมดา",
  useLogoByDefault: true,
  useLineIdByDefault: true,
  usePhoneByDefault: true,
  useSloganByDefault: true,
  useContactExtrasByDefault: false,
  useBrandContextByDefault: true,
  useCtaAndHashtagsByDefault: true,
};

export async function runBrandProfileTests(): Promise<void> {
  // 1. Zod validation normalizes hashtags, quotes, and rejects bad scale/URL
  {
    const parsed = saveWorkspaceBrandProfileSchema.parse({
      logoUrl: "/api/files/my-logo.png",
      logoPosition: "top-right",
      logoScale: 0.2,
      logoOpacity: 0.85,
      lineId: "  @steakboss  ",
      phone: "",
      quotes: ["  คำคม 1  ", "   ", "คำคม 2"],
      defaultHashtags: ["Steakboss", " #Foodie ", "  "],
    });
    assert.equal(parsed.lineId, "@steakboss");
    assert.equal(parsed.phone, null);
    assert.deepEqual(parsed.quotes, ["คำคม 1", "คำคม 2"]);
    assert.deepEqual(parsed.defaultHashtags, ["#Steakboss", "#Foodie"]);

    const invalidUrl = saveWorkspaceBrandProfileSchema.safeParse({
      logoUrl: "javascript:alert(1)",
    });
    assert.equal(invalidUrl.success, false);
  }

  // 2. Prompt injection includes ONLY ticked fields
  {
    const onlyLineAndPhone = buildBrandPromptSection(FULL_PROFILE, {
      includeLineId: true,
      includePhone: true,
      includeSlogan: false,
      includeContactExtras: false,
      includeBrandContext: false,
      includeCtaAndHashtags: false,
    });
    assert.ok(onlyLineAndPhone.includes("@steakboss"));
    assert.ok(onlyLineAndPhone.includes("081-234-5678"));
    assert.equal(onlyLineAndPhone.includes(FULL_PROFILE.slogan!), false);
    assert.equal(onlyLineAndPhone.includes("https://steakboss.co.th"), false);
    assert.equal(onlyLineAndPhone.includes("#Steakboss"), false);
  }

  // 3. Prompt injection returns empty string when nothing is ticked
  {
    const empty = buildBrandPromptSection(FULL_PROFILE, {
      includeLineId: false,
      includePhone: false,
      includeSlogan: false,
      includeContactExtras: false,
      includeBrandContext: false,
      includeCtaAndHashtags: false,
    });
    assert.equal(empty, "");
  }

  // 4. Prompt injection includes all brand fields when all are ticked
  {
    const fullSection = buildBrandPromptSection(FULL_PROFILE, {
      includeLineId: true,
      includePhone: true,
      includeSlogan: true,
      includeContactExtras: true,
      includeBrandContext: true,
      includeCtaAndHashtags: true,
    });
    assert.ok(fullSection.includes("Steakboss"));
    assert.ok(fullSection.includes("@steakboss"));
    assert.ok(fullSection.includes("081-234-5678"));
    assert.ok(fullSection.includes("เนื้อนุ่มระดับพรีเมียม"));
    assert.ok(fullSection.includes("ความสุขเริ่มต้นจากสเต๊กดีๆ สักจาน"));
    assert.ok(fullSection.includes("https://steakboss.co.th"));
    assert.ok(fullSection.includes("สุขุมวิท 24"));
    assert.ok(fullSection.includes("Dry-Aged 45 วัน"));
    assert.ok(fullSection.includes("ราคาถูกมาก"));
    assert.ok(fullSection.includes("#Steakboss"));
    assert.ok(fullSection.includes("จองโต๊ะหรือสั่งเดลิเวอรี"));
  }

  // 5. Default tick options respect BOTH default flags AND field availability
  {
    const defaultsFull = getDefaultTextBrandOptions(FULL_PROFILE);
    assert.equal(defaultsFull.includeLineId, true);
    assert.equal(defaultsFull.includePhone, true);
    assert.equal(defaultsFull.includeSlogan, true);
    assert.equal(defaultsFull.includeContactExtras, false);
    assert.equal(defaultsFull.includeBrandContext, true);
    assert.equal(defaultsFull.includeCtaAndHashtags, true);

    const emptyProfile = createEmptyBrandProfile("EmptyBrand");
    const defaultsEmpty = getDefaultTextBrandOptions(emptyProfile);
    assert.equal(defaultsEmpty.includeLineId, false);
    assert.equal(defaultsEmpty.includePhone, false);
    assert.equal(defaultsEmpty.includeSlogan, false);
    assert.equal(defaultsEmpty.includeBrandContext, false);

    const availability = getBrandFieldAvailability(emptyProfile);
    assert.equal(availability.hasAnyTextField, false);
    assert.equal(availability.logo, false);
  }

  // 6. Safe local filename extraction prevents path traversal
  {
    assert.equal(
      extractSafeLocalFilename("https://vibepost.online/api/files/1700-abc.png"),
      "1700-abc.png"
    );
    assert.equal(extractSafeLocalFilename("/api/files/my_logo.webp"), "my_logo.webp");
    assert.equal(extractSafeLocalFilename("/api/files/../../etc/passwd"), null);
    assert.equal(extractSafeLocalFilename("https://evil.example/image.png"), null);
  }

  // 7. Sharp logo overlay composites cleanly onto base image buffer across corners
  {
    const baseImg = await sharp({
      create: { width: 400, height: 400, channels: 3, background: { r: 30, g: 30, b: 30 } },
    })
      .jpeg()
      .toBuffer();

    const logoImg = await sharp({
      create: { width: 120, height: 60, channels: 4, background: { r: 255, g: 50, b: 50, alpha: 1 } },
    })
      .png()
      .toBuffer();

    const composited = await applyLogoOverlayToBuffer(baseImg, logoImg, {
      position: "bottom-right",
      scale: 0.2,
      opacity: 0.95,
    });

    const meta = await sharp(composited).metadata();
    assert.equal(meta.width, 400);
    assert.equal(meta.height, 400);
    assert.equal(meta.format, "jpeg");

    // Verify bottom-right area actually changed from dark gray (30,30,30) toward red logo,
    // while top-left stayed untouched dark gray
    const bottomRightCrop = await sharp(composited)
      .extract({ left: 320, top: 350, width: 40, height: 25 })
      .toBuffer();
    const bottomRightStats = await sharp(bottomRightCrop).stats();
    assert.ok(
      bottomRightStats.channels[0].mean > 200,
      `Expected red channel mean > 200 in bottom-right corner, got ${bottomRightStats.channels[0].mean}`
    );

    const topLeftCrop = await sharp(composited)
      .extract({ left: 10, top: 10, width: 40, height: 40 })
      .toBuffer();
    const topLeftStats = await sharp(topLeftCrop).stats();
    assert.ok(
      topLeftStats.channels[0].mean < 45,
      `Expected untouched dark gray in top-left corner, got ${topLeftStats.channels[0].mean}`
    );
  }

  console.log("  ✓ brand-profile.test.ts passed (7 assertions)");
}
