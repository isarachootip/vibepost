-- AlterTable
ALTER TABLE "VideoGenerationJob" ADD COLUMN "resolution" TEXT NOT NULL DEFAULT '720p';
ALTER TABLE "VideoGenerationJob" ALTER COLUMN "durationSeconds" SET DEFAULT 8;
