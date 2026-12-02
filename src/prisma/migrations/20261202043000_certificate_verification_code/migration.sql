-- AlterTable
ALTER TABLE "Certificate" ADD COLUMN IF NOT EXISTS "verificationCode" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Certificate_verificationCode_key" ON "Certificate"("verificationCode");
