import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const PROJECT_ROOT = path.resolve(__dirname, "..");
const GLOBALS_CSS_PATH = path.join(PROJECT_ROOT, "src", "app", "globals.css");
const SRC_ROOT = path.join(PROJECT_ROOT, "src");

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(fullPath));
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

export async function runThemeContrastTests(): Promise<void> {
  const css = fs.readFileSync(GLOBALS_CSS_PATH, "utf8");

  // 1. Verify soft selected tokens exist in both Dark and Light theme blocks
  const darkTokens = [
    "--selected-primary-bg:",
    "--selected-primary-border:",
    "--selected-primary-ink:",
    "--selected-primary-ring:",
    "--selected-teal-bg:",
    "--selected-teal-border:",
    "--selected-teal-ink:",
    "--selected-teal-ring:",
  ];

  const lightBlockIndex = css.indexOf('[data-theme="light"]');
  assert.ok(lightBlockIndex > 0, "Expected [data-theme=\"light\"] block in globals.css");
  const darkSection = css.slice(0, lightBlockIndex);
  const lightSection = css.slice(lightBlockIndex);

  for (const token of darkTokens) {
    assert.ok(darkSection.includes(token), `Missing dark theme token ${token}`);
    assert.ok(lightSection.includes(token), `Missing light theme token ${token}`);
  }

  // 2. Verify soft selected surface utility classes and solid-tint child guardrails
  assert.ok(css.includes(".neu-selected-primary"), "Missing .neu-selected-primary class in globals.css");
  assert.ok(css.includes(".neu-selected-teal"), "Missing .neu-selected-teal class in globals.css");
  assert.match(
    css,
    /\.neu-tint-primary\s*>\s*\*,[\s\S]*?\.neu-tint-teal\s*>\s*\*\s*\{[\s\S]*?--foreground:\s*#ffffff;/,
    "Missing child CSS variable contrast guardrail for .neu-tint-primary > * and .neu-tint-teal > *"
  );

  // 3. Scan all source files for conflicting dark/same-hue text utilities on solid neu-tint-* strings
  const conflictingPattern =
    /neu-tint-(primary|teal)[^"'\n`]*\btext-(primary-ink|foreground|muted-foreground|primary|teal-[456]00)\b/;
  const reverseConflictingPattern =
    /\btext-(primary-ink|foreground|muted-foreground|primary|teal-[456]00)\b[^"'\n`]*neu-tint-(primary|teal)/;

  const violations: string[] = [];
  for (const filePath of collectSourceFiles(SRC_ROOT)) {
    const content = fs.readFileSync(filePath, "utf8");
    const lines = content.split(/\r?\n/);
    lines.forEach((line, index) => {
      if (conflictingPattern.test(line) || reverseConflictingPattern.test(line)) {
        const rel = path.relative(PROJECT_ROOT, filePath);
        violations.push(`${rel}:${index + 1}: ${line.trim()}`);
      }
    });
  }

  assert.equal(
    violations.length,
    0,
    `Found conflicting text colors on solid neu-tint-* elements:\n${violations.join("\n")}`
  );

  // 4. Verify edge-case UX fixes in BrandInjectionPicker and StudioArticleWriterCard
  const brandPickerPath = path.join(
    SRC_ROOT,
    "components",
    "brand",
    "BrandInjectionPicker.tsx"
  );
  const brandPicker = fs.readFileSync(brandPickerPath, "utf8");
  assert.ok(
    !brandPicker.includes("accent-primary"),
    "BrandInjectionPicker should use a custom high-contrast check indicator instead of accent-primary"
  );
  assert.ok(
    brandPicker.includes("neu-selected-primary"),
    "BrandInjectionPicker should use .neu-selected-primary for checked chips"
  );

  const studioWriterPath = path.join(
    SRC_ROOT,
    "app",
    "dashboard",
    "ai-studio",
    "StudioArticleWriterCard.tsx"
  );
  const studioWriter = fs.readFileSync(studioWriterPath, "utf8");
  assert.ok(
    !studioWriter.includes("opacity-65"),
    "StudioArticleWriterCard should not dim format tabs with opacity-65"
  );
  assert.ok(
    studioWriter.includes("neu-selected-primary"),
    "StudioArticleWriterCard should use .neu-selected-primary for selected format tab"
  );

  console.log("  ✓ theme-contrast.test.ts passed");
}
