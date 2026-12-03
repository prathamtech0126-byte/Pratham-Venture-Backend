import { Request, Response } from "express";
import { Prisma } from "@prisma/client";
import prisma from "../config/db";
import {
  createCertificateSchema,
  updateCertificateSchema,
} from "../schemas/certificate.schema";
import { parseId } from "../utils/parseId";
import { parseSoftDeleteStatus, softDeleteWhere, withStatus } from "../utils/softDelete";

export async function createCertificate(req: Request, res: Response) {
  const parsed = createCertificateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
  }

  const certificateNumber = parsed.data.certificateNumber?.trim() || null;
  if (!certificateNumber) {
    return res.status(400).json({ error: "Certificate number is required for verification" });
  }

  // Public verify uses certificate number only — no separate verification code.
  const certificate = await prisma.certificate.create({
    data: {
      ...parsed.data,
      certificateNumber,
      verificationCode: null,
      modules: parsed.data.modules ?? Prisma.JsonNull,
    },
  });
  return res.status(201).json(withStatus(certificate));
}

export async function listCertificates(req: Request, res: Response) {
  const page = Math.max(1, parseInt(String(req.query.page ?? "1"), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? "20"), 10) || 20));
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const company = typeof req.query.company === "string" ? req.query.company.trim() : "";
  const certificateNumber =
    typeof req.query.certificateNumber === "string"
      ? req.query.certificateNumber.trim()
      : "";
  const status = parseSoftDeleteStatus(req);

  if (!status) {
    return res.status(400).json({ error: "Invalid status. Use active, inactive, or all." });
  }

  const where: Prisma.CertificateWhereInput = {
    ...softDeleteWhere(status),
    ...(search
      ? {
          OR: [
            { studentName: { contains: search, mode: "insensitive" as const } },
            { phoneNumber: { contains: search, mode: "insensitive" as const } },
            {
              certificateNumber: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            {
              verificationCode: {
                contains: search,
                mode: "insensitive" as const,
              },
            },
            { courseName: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(company
      ? { company: { equals: company, mode: "insensitive" as const } }
      : {}),
    ...(certificateNumber
      ? {
          certificateNumber: {
            equals: certificateNumber,
            mode: "insensitive" as const,
          },
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.certificate.count({ where }),
    prisma.certificate.findMany({
      where,
      orderBy: [{ certificateDate: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return res.json({
    data: rows.map(withStatus),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function getCertificate(req: Request, res: Response) {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "Invalid id" });
  }

  const status = parseSoftDeleteStatus(req);
  if (!status) {
    return res.status(400).json({ error: "Invalid status. Use active, inactive, or all." });
  }

  const certificate = await prisma.certificate.findFirst({
    where: { id, ...softDeleteWhere(status) },
  });
  if (!certificate) {
    return res.status(404).json({ error: "Certificate not found" });
  }

  return res.json(withStatus(certificate));
}

export async function updateCertificate(req: Request, res: Response) {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "Invalid id" });
  }

  const parsed = updateCertificateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
  }

  const { restore, ...fields } = parsed.data;
  const existing = await prisma.certificate.findUnique({ where: { id } });
  if (!existing) {
    return res.status(404).json({ error: "Certificate not found" });
  }

  if (existing.deletedAt && !restore) {
    return res.status(404).json({
      error: 'Certificate not found (inactive). Pass { "restore": true } to restore it.',
    });
  }

  const data: Prisma.CertificateUpdateInput = {
    ...(restore ? { deletedAt: null } : {}),
  };

  if (fields.company !== undefined) data.company = fields.company;
  if (fields.studentName !== undefined && fields.studentName !== null) {
    data.studentName = fields.studentName;
  }
  if (fields.phoneNumber !== undefined) data.phoneNumber = fields.phoneNumber;
  if (fields.certificateNumber !== undefined) {
    const nextNumber =
      typeof fields.certificateNumber === "string"
        ? fields.certificateNumber.trim() || null
        : fields.certificateNumber;
    if (!nextNumber && !existing.certificateNumber) {
      return res.status(400).json({ error: "Certificate number is required for verification" });
    }
    data.certificateNumber = nextNumber;
  }
  // Keep verificationCode unused going forward (verify by certificate number only).
  if (fields.verificationCode !== undefined) {
    data.verificationCode = null;
  }
  if (fields.courseName !== undefined) data.courseName = fields.courseName;
  if (fields.courseDescription !== undefined) {
    data.courseDescription = fields.courseDescription;
  }
  if (fields.trainingPeriod !== undefined) data.trainingPeriod = fields.trainingPeriod;
  if (fields.duration !== undefined) data.duration = fields.duration;
  if (fields.curriculumTitle !== undefined) data.curriculumTitle = fields.curriculumTitle;
  if (fields.curriculumIntro !== undefined) data.curriculumIntro = fields.curriculumIntro;
  if (fields.modules !== undefined) {
    data.modules = fields.modules === null ? Prisma.JsonNull : fields.modules;
  }
  if (fields.certificateDate !== undefined) data.certificateDate = fields.certificateDate;
  if (fields.contentMode !== undefined) data.contentMode = fields.contentMode;
  if (fields.customContent !== undefined) data.customContent = fields.customContent;

  const certificate = await prisma.certificate.update({
    where: { id },
    data,
  });

  return res.json(withStatus(certificate));
}

export async function deleteCertificate(req: Request, res: Response) {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "Invalid id" });
  }

  const existing = await prisma.certificate.findFirst({
    where: { id, deletedAt: null },
  });
  if (!existing) {
    return res.status(404).json({ error: "Certificate not found" });
  }

  await prisma.certificate.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
  return res.json({ success: true });
}

/** GET /api/certificates/:id/verification-logs — device / IP history for this cert */
export async function listCertificateVerificationLogs(req: Request, res: Response) {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "Invalid id" });
  }

  const certificate = await prisma.certificate.findUnique({ where: { id } });
  if (!certificate) {
    return res.status(404).json({ error: "Certificate not found" });
  }

  const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? "50"), 10) || 50));

  const logs = await prisma.certificateVerificationLog.findMany({
    where: {
      OR: [
        { certificateId: id },
        ...(certificate.certificateNumber
          ? [
              {
                certificateNumber: {
                  equals: certificate.certificateNumber,
                  mode: "insensitive" as const,
                },
              },
            ]
          : []),
      ],
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return res.json({
    data: logs.map((log) => ({
      id: String(log.id),
      certificateId: log.certificateId != null ? String(log.certificateId) : null,
      certificateNumber: log.certificateNumber,
      success: log.success,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      deviceType: log.deviceType,
      browser: log.browser,
      os: log.os,
      acceptLanguage: log.acceptLanguage,
      createdAt: log.createdAt.toISOString(),
    })),
  });
}
