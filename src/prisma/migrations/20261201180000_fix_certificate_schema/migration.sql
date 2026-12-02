-- Recreate Certificate to match the student-certificate model
DROP TABLE IF EXISTS "Certificate";

CREATE TABLE "Certificate" (
    "id" SERIAL NOT NULL,
    "company" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "phoneNumber" TEXT,
    "certificateNumber" TEXT,
    "certificateDate" TIMESTAMP(3),
    "contentMode" "DocumentContentMode" NOT NULL DEFAULT 'TEMPLATE',
    "customContent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "workspace" "Workspace" NOT NULL DEFAULT 'ADMIN',

    CONSTRAINT "Certificate_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Certificate_studentName_idx" ON "Certificate"("studentName");
CREATE INDEX "Certificate_certificateNumber_idx" ON "Certificate"("certificateNumber");
CREATE INDEX "Certificate_phoneNumber_idx" ON "Certificate"("phoneNumber");
CREATE INDEX "Certificate_deletedAt_idx" ON "Certificate"("deletedAt");
CREATE INDEX "Certificate_workspace_deletedAt_idx" ON "Certificate"("workspace", "deletedAt");
