import { Request, Response } from "express";
import prisma from "../config/db";
import { parseClientDevice } from "../utils/clientDevice";

/**
 * Public third-party verification used by the School of Maintenance Practices
 * website (`GET /api/students/by-verification-id/:id`).
 *
 * Lookup is by **certificate number only**.
 * Every attempt is stored with device / IP details.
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

  const device = parseClientDevice(req);

  const certificate = await prisma.certificate.findFirst({
    where: {
      deletedAt: null,
      certificateNumber: { equals: raw, mode: "insensitive" },
    },
  });

  // Always log the attempt (success or not found)
  try {
    await prisma.certificateVerificationLog.create({
      data: {
        certificateId: certificate?.id ?? null,
        certificateNumber: certificate?.certificateNumber || raw,
        success: Boolean(certificate),
        ipAddress: device.ipAddress,
        userAgent: device.userAgent,
        deviceType: device.deviceType,
        browser: device.browser,
        os: device.os,
        acceptLanguage: device.acceptLanguage,
      },
    });
  } catch (err) {
    console.error("Failed to write certificate verification log", err);
  }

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
