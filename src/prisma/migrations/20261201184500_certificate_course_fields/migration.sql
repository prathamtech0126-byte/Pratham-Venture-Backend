-- AlterTable
ALTER TABLE "Certificate" ADD COLUMN IF NOT EXISTS "courseName" TEXT;
ALTER TABLE "Certificate" ADD COLUMN IF NOT EXISTS "courseDescription" TEXT;
ALTER TABLE "Certificate" ADD COLUMN IF NOT EXISTS "trainingPeriod" TEXT;
ALTER TABLE "Certificate" ADD COLUMN IF NOT EXISTS "duration" TEXT;
ALTER TABLE "Certificate" ADD COLUMN IF NOT EXISTS "curriculumTitle" TEXT;
ALTER TABLE "Certificate" ADD COLUMN IF NOT EXISTS "curriculumIntro" TEXT;
ALTER TABLE "Certificate" ADD COLUMN IF NOT EXISTS "modules" JSONB;
