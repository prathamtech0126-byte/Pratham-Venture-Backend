-- CreateTable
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

-- CreateIndex
CREATE INDEX "Certificate_studentName_idx" ON "Certificate"("studentName");

-- CreateIndex
CREATE INDEX "Certificate_certificateNumber_idx" ON "Certificate"("certificateNumber");

-- CreateIndex
CREATE INDEX "Certificate_phoneNumber_idx" ON "Certificate"("phoneNumber");

-- CreateIndex
CREATE INDEX "Certificate_deletedAt_idx" ON "Certificate"("deletedAt");

-- CreateIndex
CREATE INDEX "Certificate_workspace_deletedAt_idx" ON "Certificate"("workspace", "deletedAt");
