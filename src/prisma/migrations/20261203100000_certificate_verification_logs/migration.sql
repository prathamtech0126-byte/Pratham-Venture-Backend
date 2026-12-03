-- CreateTable
CREATE TABLE "CertificateVerificationLog" (
    "id" SERIAL NOT NULL,
    "certificateId" INTEGER,
    "certificateNumber" TEXT NOT NULL,
    "success" BOOLEAN NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "deviceType" TEXT,
    "browser" TEXT,
    "os" TEXT,
    "acceptLanguage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CertificateVerificationLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CertificateVerificationLog_certificateId_createdAt_idx" ON "CertificateVerificationLog"("certificateId", "createdAt");

-- CreateIndex
CREATE INDEX "CertificateVerificationLog_certificateNumber_idx" ON "CertificateVerificationLog"("certificateNumber");

-- CreateIndex
CREATE INDEX "CertificateVerificationLog_createdAt_idx" ON "CertificateVerificationLog"("createdAt");

-- CreateIndex
CREATE INDEX "CertificateVerificationLog_ipAddress_idx" ON "CertificateVerificationLog"("ipAddress");

-- AddForeignKey
ALTER TABLE "CertificateVerificationLog" ADD CONSTRAINT "CertificateVerificationLog_certificateId_fkey" FOREIGN KEY ("certificateId") REFERENCES "Certificate"("id") ON DELETE SET NULL ON UPDATE CASCADE;
