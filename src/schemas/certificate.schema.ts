import { z } from "zod";
import { optionalIsoDate, restoreField } from "./common";
import {
  contentModeSchema,
  customContentSchema,
  hasCustomContent,
  isCustomMode,
} from "./documentContent.schema";

const moduleSchema = z.object({
  module: z.string().min(1).max(50),
  title: z.string().min(1).max(500),
});

const certificateObjectSchema = z.object({
  company: z.string().min(1).max(200),
  studentName: z.string().max(200).optional().nullable(),
  phoneNumber: z.string().max(30).optional().nullable(),
  certificateNumber: z.string().max(100).optional().nullable(),
  verificationCode: z.string().max(100).optional().nullable(),
  courseName: z.string().max(300).optional().nullable(),
  courseDescription: z.string().max(5000).optional().nullable(),
  trainingPeriod: z.string().max(200).optional().nullable(),
  duration: z.string().max(100).optional().nullable(),
  curriculumTitle: z.string().max(300).optional().nullable(),
  curriculumIntro: z.string().max(5000).optional().nullable(),
  modules: z.array(moduleSchema).max(20).optional().nullable(),
  certificateDate: optionalIsoDate,
  contentMode: contentModeSchema,
  customContent: customContentSchema,
});

export const createCertificateSchema = certificateObjectSchema
  .superRefine((data, ctx) => {
    if (isCustomMode(data.contentMode)) {
      if (!hasCustomContent(data.customContent)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Custom content is required in custom mode",
          path: ["customContent"],
        });
      }
      return;
    }
    if (!data.studentName?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Student name is required",
        path: ["studentName"],
      });
    }
  })
  .transform((data) => ({
    ...data,
    studentName: data.studentName?.trim() || "Custom Document",
  }));

export const updateCertificateSchema = certificateObjectSchema
  .partial()
  .extend({
    restore: restoreField,
  });

export type CreateCertificateInput = z.infer<typeof createCertificateSchema>;
export type UpdateCertificateInput = z.infer<typeof updateCertificateSchema>;
