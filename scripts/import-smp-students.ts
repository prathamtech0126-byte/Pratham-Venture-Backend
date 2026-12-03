/**
 * Import School of Maintenance Practices students.json → Certificate rows.
 *
 * Only maps fields we use:
 *   studentId   → certificateNumber  (Verify page)
 *   fullName    → studentName
 *   mobile      → phoneNumber
 *   courseName  → courseName
 *   createdAt   → certificateDate (issued date)
 *   company     → "School of Maintenance Practices"
 *
 * Ignored from JSON: id, email, createdBy, certificateUrl, isVerified, instituteName
 *
 * Usage:
 *   npx ts-node scripts/import-smp-students.ts
 *   npx ts-node scripts/import-smp-students.ts scripts/data/students.json
 */
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { PrismaClient, Workspace } from "@prisma/client";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const COMPANY = "School of Maintenance Practices";
const DEFAULT_JSON = path.resolve(__dirname, "data/students.json");

type StudentRow = {
  studentId?: unknown;
  fullName?: unknown;
  mobile?: unknown;
  courseName?: unknown;
  createdAt?: unknown;
};

function asTrimmedString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const t = value.trim();
  return t ? t : null;
}

function parseIssuedDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const d = new Date(value.trim());
  return Number.isNaN(d.getTime()) ? null : d;
}

async function main() {
  const jsonPath = path.resolve(process.argv[2] || DEFAULT_JSON);
  if (!fs.existsSync(jsonPath)) {
    console.error(`JSON not found: ${jsonPath}`);
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  if (!Array.isArray(raw)) {
    console.error("Expected a JSON array of students.");
    process.exit(1);
  }

  const prisma = new PrismaClient();
  let created = 0;
  let updated = 0;
  let skipped = 0;

  try {
    for (const [index, row] of (raw as StudentRow[]).entries()) {
      const certificateNumber = asTrimmedString(row.studentId);
      const studentName = asTrimmedString(row.fullName);
      const phoneNumber = asTrimmedString(row.mobile);
      const courseName = asTrimmedString(row.courseName);
      const certificateDate = parseIssuedDate(row.createdAt);

      if (!certificateNumber || !studentName) {
        console.warn(
          `SKIP #${index + 1}: missing studentId or fullName`,
          { studentId: row.studentId, fullName: row.fullName },
        );
        skipped += 1;
        continue;
      }

      const existing = await prisma.certificate.findFirst({
        where: {
          deletedAt: null,
          certificateNumber: { equals: certificateNumber, mode: "insensitive" },
        },
      });

      const data = {
        company: COMPANY,
        studentName,
        phoneNumber,
        certificateNumber,
        courseName,
        certificateDate,
        verificationCode: null as string | null,
        contentMode: "TEMPLATE" as const,
        workspace: Workspace.ADMIN,
      };

      if (existing) {
        await prisma.certificate.update({
          where: { id: existing.id },
          data,
        });
        updated += 1;
        console.log(`UPDATE ${certificateNumber} → ${studentName}`);
      } else {
        await prisma.certificate.create({ data });
        created += 1;
        console.log(`CREATE ${certificateNumber} → ${studentName}`);
      }
    }

    console.log("\nDone.");
    console.log({ created, updated, skipped, total: raw.length });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
