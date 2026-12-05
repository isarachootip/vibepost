"use client";

import React, { useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { generateAICaptionsFromMediaAction } from "@/lib/actions/ai-generation";
import { BrandInjectionPicker } from "@/components/brand/BrandInjectionPicker";
import { getDefaultTextBrandOptions } from "@/lib/services/brand-prompt.service";
import type {
  TextBrandInjectionOptions,
  WorkspaceBrandProfileDTO,
} from "@/lib/validations/brand-profile.schema";
import {
  Sparkles,
  Upload,
  Image as ImageIcon,
  Film,
  X,
  Copy,
  Check,
  Send,
  Loader2,
  Wand2,
  RotateCcw,
} from "lucide-react";

const CAPTION_STYLES = [
  {
    id: "playful",
    label: "🎉 Playful",
    desc: "สนุก เป็นกันเอง",
    gradient: "from-amber-400 to-orange-500",
    bg: "neu-raised neu-grain bg-amber-500/5",
    border: "border-amber-500/25",
    badge: "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/25",
    textColor: "text-foreground",
  },
  {
    id: "emotional",
    label: "💖 Emotional",
    desc: "ลึกซึ้ง สัมผัสใจ",
    gradient: "from-pink-500 to-rose-500",
    bg: "neu-raised neu-grain bg-rose-500/5",
    border: "border-rose-500/25",
    badge: "bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/25",
    textColor: "text-foreground",
  },
  {
    id: "promotional",
    label: "🚀 Promotional",
    desc: "โปรโมทสินค้า ยอดขายพุ่ง",
    gradient: "from-violet-500 to-indigo-500",
    bg: "neu-raised neu-grain bg-primary/5",
    border: "border-primary/25",
    badge: "bg-primary/15 text-primary border-primary/25",
    textColor: "text-foreground",
  },
  {
    id: "minimalist",
    label: "✨ Minimalist",
    desc: "กระชับ สั้น ทรงพลัง",
    gradient: "from-slate-400 to-slate-500",
    bg: "neu-raised neu-grain",
    border: "border-[var(--hairline-border)]",
    badge: "neu-pressed text-foreground/80 border-[var(--hairline-border)]",
    textColor: "text-foreground",
  },
  {
    id: "informative",
    label: "💡 Informative",
    desc: "ให้ข้อมูล ความรู้ สาระ",
    gradient: "from-teal-400 to-cyan-500",
    bg: "neu-raised neu-grain bg-teal-500/5",
    border: "border-teal-500/25",
    badge: "bg-teal-500/15 text-teal-600 dark:text-teal-300 border-teal-500/25",
    textColor: "text-foreground",
  },
];

const LANGUAGES = [
  { id: "Thai", label: "🇹🇭 ภาษาไทย" },
  { id: "English", label: "🇬🇧 English" },
  { id: "Japanese", label: "🇯🇵 日本語" },
  { id: "Chinese (Simplified)", label: "🇨🇳 中文" },
];

type Captions = {
  playful: string;
  emotional: string;
  promotional: string;
  minimalist: string;
  informative: string;
};

export function AICaptionClient({
  brandProfile = null,
}: {
  brandProfile?: WorkspaceBrandProfileDTO | null;
}) {
  const router = useRouter();

  // Upload state
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const [uploadedFileUrl, setUploadedFileUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [isDragOver, setIsDragOver] = useState(false);

  // Generation state
  const [context, setContext] = useState("");
  const [language, setLanguage] = useState("Thai");
  const [brandOptions, setBrandOptions] = useState<TextBrandInjectionOptions>(() =>
    getDefaultTextBrandOptions(brandProfile)
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [captions, setCaptions] = useState<Captions | null>(null);
  const [genError, setGenError] = useState("");

  // Copy state
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback(async (file: File) => {
    const allowedTypes = [
      "image/jpeg", "image/png", "image/gif", "image/webp",
      "video/mp4", "video/webm", "video/quicktime",
    ];
    if (!allowedTypes.includes(file.type)) {
      setUploadError("ไฟล์ที่รองรับ: JPEG, PNG, GIF, WEBP, MP4, WEBM, MOV");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setUploadError("ไฟล์ต้องมีขนาดไม่เกิน 50MB");
      return;
    }

    setUploadError("");
    setCaptions(null);
    setGenError("");

    const isVideo = file.type.startsWith("video/");
    setMediaType(isVideo ? "video" : "image");

    // Create local preview URL
    const localUrl = URL.createObjectURL(file);
    setPreviewUrl(localUrl);

    // Upload to server
    setIsUploading(true);
    setUploadedFileUrl(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");
      setUploadedFileUrl(data.url);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Upload error";
      setUploadError("อัปโหลดไม่สำเร็จ: " + msg);
    } finally {
      setIsUploading(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFileSelect(file);
    },
    [handleFileSelect]
  );

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };
  const handleDragLeave = () => setIsDragOver(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handleClearMedia = () => {
    setPreviewUrl(null);
    setUploadedFileUrl(null);
    setCaptions(null);
    setGenError("");
    setUploadError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleGenerate = async () => {
    if (!uploadedFileUrl) {
      setGenError("กรุณาอัปโหลดรูปภาพหรือวิดีโอก่อน");
      return;
    }
    setIsGenerating(true);
    setGenError("");
    setCaptions(null);

    try {
      const res = await generateAICaptionsFromMediaAction(
        uploadedFileUrl,
        mediaType,
        context,
        language,
        brandOptions
      );
      if (res.success && res.captions) {
        setCaptions(res.captions as Captions);
      } else {
        setGenError(res.error || "เกิดข้อผิดพลาด กรุณาลองใหม่");
      }
    } catch (err: unknown) {
      setGenError(err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการเชื่อมต่อ");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // fallback
    }
  };

  const handleSendToPublisher = (captionText: string) => {
    const textParam = encodeURIComponent(captionText);
    const mediaParam = uploadedFileUrl ? encodeURIComponent(uploadedFileUrl) : "";
    const typeParam = mediaType;
    const mode = mediaType === "video" ? "video" : "single";
    router.push(
      `/dashboard/multi-post?preset=studio&mode=${mode}&text=${textParam}&media=${mediaParam}&type=${typeParam}`
    );
  };

  const hasResults = captions !== null;

  return (
    <div className="p-4 md:p-8 space-y-8 animate-in fade-in duration-500 min-h-screen w-full max-w-[1400px] mx-auto">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between border-b border-[var(--hairline-border)] pb-5 gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-primary via-violet-500 to-teal-400 mb-2 tracking-tight flex items-center gap-3">
            <Wand2 className="w-8 h-8 text-primary animate-pulse" />
            AI Caption Generator
          </h1>
          <p className="text-muted-foreground font-medium">
            อัปโหลดรูปภาพหรือวิดีโอ แล้วให้ AI คิดแคปชันสไตล์ต่างๆ ให้คุณในคลิกเดียว
          </p>
        </div>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full">
        {/* Left: Upload & Options */}
        <div className="lg:col-span-5 space-y-5">
          {/* Upload Zone */}
          <div className="neu-raised neu-grain rounded-3xl p-6">
            <div className="flex items-center gap-2 border-b border-[var(--hairline-border)] pb-3 mb-5">
              <Upload className="w-5 h-5 text-primary" />
              <h2 className="font-display font-extrabold text-foreground text-lg">1. อัปโหลดสื่อของคุณ</h2>
            </div>

            {!previewUrl ? (
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
                className={`relative border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition-all min-h-[260px] p-8 group
                  ${isDragOver
                    ? "border-primary bg-primary/10 scale-[1.01]"
                    : "border-[var(--hairline-border)] neu-pressed hover:border-primary/40 hover:bg-primary/5"
                  }`}
              >
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 transition-all
                  ${isDragOver ? "neu-tint-primary" : "neu-raised group-hover:neu-tint-primary"}`}>
                  <Upload className={`w-8 h-8 transition-colors ${isDragOver ? "text-primary" : "text-muted-foreground group-hover:text-primary"}`} />
                </div>
                <p className="font-bold text-foreground text-sm mb-1">
                  ลากวางไฟล์ที่นี่ หรือคลิกเพื่อเลือก
                </p>
                <p className="text-xs text-muted-foreground max-w-[220px]">
                  รองรับ JPG, PNG, GIF, WEBP, MP4, WEBM, MOV (สูงสุด 50MB)
                </p>
                <div className="flex items-center gap-3 mt-5">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 neu-raised rounded-full text-xs text-foreground/80 font-medium">
                    <ImageIcon className="w-3.5 h-3.5 text-primary" /> รูปภาพ
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 neu-raised rounded-full text-xs text-foreground/80 font-medium">
                    <Film className="w-3.5 h-3.5 text-teal-500" /> วิดีโอ
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,video/quicktime"
                  onChange={handleInputChange}
                />
              </div>
            ) : (
              <div className="space-y-3 animate-in zoom-in-95 duration-200">
                <div className="relative rounded-2xl overflow-hidden border border-[var(--hairline-border)] neu-pressed bg-black/90 group">
                  {mediaType === "video" ? (
                    <video
                      src={previewUrl}
                      className="w-full max-h-[280px] object-contain"
                      controls
                      muted
                    />
                  ) : (
                    <img
                      src={previewUrl}
                      alt="Uploaded media"
                      className="w-full max-h-[280px] object-contain"
                    />
                  )}
                  <button
                    onClick={handleClearMedia}
                    className="absolute top-3 right-3 bg-destructive hover:bg-destructive/90 text-white p-2 rounded-full shadow-lg transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  {/* Media type badge */}
                  <div className="absolute top-3 left-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold shadow-md
                      ${mediaType === "video" ? "bg-violet-600 text-white" : "bg-primary text-white"}`}>
                      {mediaType === "video" ? "🎬 Video" : "🖼️ Image"}
                    </span>
                  </div>
                </div>

                {isUploading ? (
                  <div className="p-3 bg-primary/10 border border-primary/25 rounded-xl text-xs text-primary font-semibold flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    กำลังอัปโหลดไฟล์...
                  </div>
                ) : uploadedFileUrl ? (
                  <div className="p-3 bg-teal-500/10 border border-teal-500/25 rounded-xl text-xs text-teal-600 dark:text-teal-300 font-semibold flex items-center gap-2">
                    <Check className="w-4 h-4 shrink-0" />
                    อัปโหลดสำเร็จ! พร้อมสำหรับการวิเคราะห์ AI
                  </div>
                ) : null}

                <button
                  onClick={handleClearMedia}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive transition-colors font-medium"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> เปลี่ยนไฟล์
                </button>
              </div>
            )}

            {uploadError && (
              <p className="mt-3 text-xs text-destructive font-semibold bg-destructive/10 border border-destructive/25 rounded-xl p-3">
                ⚠️ {uploadError}
              </p>
            )}
          </div>

          {/* Settings */}
          <div className="neu-raised neu-grain rounded-3xl p-6 space-y-5">
            <div className="flex items-center gap-2 border-b border-[var(--hairline-border)] pb-3">
              <Sparkles className="w-5 h-5 text-primary" />
              <h2 className="font-display font-extrabold text-foreground text-lg">2. ตั้งค่าและปรับแต่ง</h2>
            </div>

            <div>
              <Label className="text-xs font-black text-muted-foreground uppercase tracking-wider block mb-2">
                บริบทเพิ่มเติม (Context) — ไม่บังคับ
              </Label>
              <Textarea
                placeholder="เช่น: สินค้าคือกาแฟดริปออร์แกนิก เหมาะสำหรับคนรักสุขภาพ ราคา 299 บาท..."
                value={context}
                onChange={(e) => setContext(e.target.value)}
                className="h-20 rounded-xl text-sm resize-none leading-relaxed"
              />
              <p className="text-[10px] text-muted-foreground mt-1">
                ใส่รายละเอียดสินค้า แบรนด์ หรือบริบทที่ต้องการให้ AI คำนึงถึงเมื่อสร้างแคปชัน
              </p>
            </div>

            <div>
              <Label className="text-xs font-black text-muted-foreground uppercase tracking-wider block mb-2">
                ภาษาของแคปชัน
              </Label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full neu-pressed border border-[var(--hairline-border)] text-foreground rounded-xl p-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary/35 font-bold [&>option]:bg-[var(--surface-elevated)] [&>option]:text-foreground"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.id} value={lang.id}>{lang.label}</option>
                ))}
              </select>
            </div>

            <BrandInjectionPicker
              profile={brandProfile}
              options={brandOptions}
              onChange={setBrandOptions}
              compact
            />

            {genError && (
              <div className="p-3 bg-destructive/10 border border-destructive/25 text-destructive rounded-xl text-xs font-semibold">
                ⚠️ {genError}
              </div>
            )}

            <Button
              onClick={handleGenerate}
              disabled={isGenerating || isUploading || !uploadedFileUrl}
              variant="tactile"
              className="w-full font-bold h-12 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  AI กำลังคิดแคปชัน 5 สไตล์...
                </>
              ) : (
                <>
                  <Wand2 className="w-5 h-5" />
                  สร้างแคปชัน 5 สไตล์ด้วย AI
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Right: Caption Results */}
        <div className="lg:col-span-7">
          <div className="neu-raised neu-grain rounded-3xl p-6">
            <div className="flex items-center gap-2 border-b border-[var(--hairline-border)] pb-3 mb-6">
              <Sparkles className="w-5 h-5 text-primary animate-pulse" />
              <h2 className="font-display font-extrabold text-foreground text-lg">3. แคปชัน 5 สไตล์ที่ AI คิดให้</h2>
            </div>

            {isGenerating ? (
              <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
                <div className="relative mb-6">
                  <div className="w-20 h-20 rounded-full neu-tint-primary flex items-center justify-center">
                    <Wand2 className="w-10 h-10 text-primary animate-bounce" />
                  </div>
                  <div className="absolute -top-1 -right-1 w-6 h-6 bg-teal-400 rounded-full animate-ping" />
                </div>
                <h4 className="font-bold text-foreground text-lg mb-2">AI กำลังวิเคราะห์สื่อของคุณ...</h4>
                <p className="text-xs text-muted-foreground max-w-[280px] leading-relaxed">
                  Gemini AI กำลังมองเห็นภาพ/วิดีโอของคุณและคิดแคปชันแบบ 5 สไตล์พร้อมกัน รอสักครู่
                </p>
                {/* Skeleton loaders */}
                <div className="w-full max-w-md mt-8 space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 neu-pressed rounded-2xl animate-pulse" />
                  ))}
                </div>
              </div>
            ) : hasResults ? (
              <div className="space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-500">
                {CAPTION_STYLES.map((style) => {
                  const text = captions![style.id as keyof Captions] || "";
                  const isCopied = copiedId === style.id;
                  return (
                    <div
                      key={style.id}
                      className={`relative border rounded-2xl p-5 transition-all ${style.border} ${style.bg}`}
                    >
                      {/* Style header */}
                      <div className="flex items-start justify-between mb-3 gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-black border ${style.badge}`}>
                            {style.label}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-medium">{style.desc}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleCopy(text, style.id)}
                            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all border
                              ${isCopied
                                ? "bg-teal-500/15 border-teal-500/30 text-teal-600 dark:text-teal-300"
                                : "neu-raised border-[var(--hairline-border)] text-foreground/80 hover:text-primary"
                              }`}
                          >
                            {isCopied ? (
                              <><Check className="w-3.5 h-3.5" /> คัดลอกแล้ว!</>
                            ) : (
                              <><Copy className="w-3.5 h-3.5" /> คัดลอก</>
                            )}
                          </button>
                          {uploadedFileUrl && (
                            <button
                              onClick={() => handleSendToPublisher(text)}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all border neu-raised border-[var(--hairline-border)] text-foreground/80 hover:bg-primary hover:text-white hover:border-primary"
                            >
                              <Send className="w-3.5 h-3.5" /> โพสต์
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Caption text */}
                      {text ? (
                        <p className={`text-sm leading-relaxed whitespace-pre-wrap ${style.textColor} font-medium`}>
                          {text}
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground italic">ไม่ได้รับแคปชันสไตล์นี้</p>
                      )}

                      {/* Gradient accent bar */}
                      <div className={`absolute left-0 top-4 bottom-4 w-1 rounded-full bg-gradient-to-b ${style.gradient}`} />
                    </div>
                  );
                })}

                {/* Regenerate button */}
                <Button
                  onClick={handleGenerate}
                  variant="neu"
                  className="w-full rounded-xl h-11 font-bold text-sm flex items-center gap-2 mt-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  สร้างแคปชันชุดใหม่ (Regenerate)
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center min-h-[400px] text-center text-muted-foreground">
                {/* Illustration */}
                <div className="relative mb-6">
                  <div className="w-24 h-24 rounded-3xl neu-pressed flex items-center justify-center">
                    <Wand2 className="w-12 h-12 text-primary/70" />
                  </div>
                  <div className="absolute -bottom-2 -right-2 w-10 h-10 rounded-xl neu-tint-teal flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-teal-500" />
                  </div>
                </div>
                <p className="font-bold text-foreground text-base">ยังไม่มีแคปชัน</p>
                <p className="text-xs text-muted-foreground mt-2 max-w-[260px] leading-relaxed">
                  อัปโหลดรูปภาพหรือวิดีโอของคุณแล้วกดปุ่ม{" "}
                  <span className="font-bold text-primary">&quot;สร้างแคปชัน 5 สไตล์&quot;</span>{" "}
                  เพื่อให้ AI วิเคราะห์และสร้างแคปชันให้ทันที
                </p>

                {/* Style preview chips */}
                <div className="flex flex-wrap gap-2 justify-center mt-6">
                  {CAPTION_STYLES.map((s) => (
                    <span
                      key={s.id}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold border ${s.badge}`}
                    >
                      {s.label}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
