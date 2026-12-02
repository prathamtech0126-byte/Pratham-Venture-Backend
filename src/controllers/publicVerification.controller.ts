import { Request, Response } from "express";
import prisma from "../config/db";

/**
 * Public third-party verification used by the School of Maintenance Practices
 * website (`GET /api/students/by-verification-id/:id`).
 *
 * Lookup is by **certificate number only** (e.g. PSM-2233 / NEBOSH-IGC-2020-00026).
 */
export async function getStudentByVerificationId(req: Request, res: Response) {
  const raw = String(req.params.id ?? "").trim();
  if (!raw) {
    return res.status(400).json({
      ok: false,
      verified: false,
      error: "Certificate number is required",
    });
  }

  const certificate = await prisma.certificate.findFirst({
    where: {
      deletedAt: null,
      certificateNumber: { equals: raw, mode: "insensitive" },
    },
  });

  if (!certificate) {
    return res.status(404).json({
      ok: false,
      verified: false,
      error: "No certificate was found for this certificate number.",
    });
  }

  const certificateNumber = certificate.certificateNumber || raw;
  const issuedAt = certificate.certificateDate ?? certificate.createdAt;

  return res.json({
    ok: true,
    verified: true,
    fullName: certificate.studentName,
    courseName: certificate.courseName ?? undefined,
    instituteName: "School of Maintenance Practices",
    certificateNumber,
    /** Aliases kept for older school clients — same as certificate number. */
    verificationCode: certificateNumber,
    verificationId: certificateNumber,
    issuedOn: issuedAt.toISOString(),
    certificates: [
      {
        id: String(certificate.id),
        certificateUrl: "",
        createdAt: issuedAt.toISOString(),
        issuedOn: issuedAt.toISOString(),
      },
    ],
  });
}
