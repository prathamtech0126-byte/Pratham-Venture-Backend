import { z } from "zod";
import { SubmissionStatus } from "@prisma/client";
import { restoreField } from "./common";
import {
  digitsOnly,
  sanitizeMultiline,
  sanitizePlainText,
} from "../utils/sanitizeContact";

const emptyToUndefined = (value: unknown) => {
  if (value === null || value === undefined) return undefined;
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
};

const siteSlugField = z
  .string()
  .trim()
  .min(1, "Site is required")
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid site");

const nameField = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters")
  .max(200, "Name is too long")
  .refine((v) => !/[<>]/.test(v), "Name contains invalid characters")
  .transform(sanitizePlainText)
  .pipe(z.string().min(2, "Name must be at least 2 characters").max(200));

const emailField = z
  .string()
  .trim()
  .max(320, "Email is too long")
  .email("Enter a valid email address")
  .transform((v) => v.toLowerCase());

const phoneField = z.preprocess(
  (value) => {
    const cleared = emptyToUndefined(value);
    if (typeof cleared !== "string") return cleared;
    const trimmed = cleared.trim();
    // Any letters → leave intact so validation rejects (numbers only).
    if (/[a-zA-Z]/.test(trimmed)) return trimmed;
    // Normalize spaces/punctuation to optional + and digits.
    const hasPlus = trimmed.startsWith("+");
    const digits = digitsOnly(trimmed);
    if (!digits) return undefined;
    return hasPlus ? `+${digits}` : digits;
  },
  z
    .string()
    .regex(/^\+?\d{7,15}$/, "Phone number must contain digits only")
    .optional()
);

const subjectField = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .min(1, "Subject is required")
    .max(300, "Subject is too long")
    .refine((v) => !/[<>]/.test(v), "Subject contains invalid characters")
    .transform(sanitizePlainText)
    .pipe(z.string().min(1).max(300))
    .optional()
);

const messageField = z
  .string()
  .transform(sanitizeMultiline)
  .pipe(
    z
      .string()
      .min(10, "Message must be at least 10 characters")
      .max(5000, "Message is too long")
  );

export const contactSchema = z.object({
  siteSlug: siteSlugField,
  name: nameField,
  email: emailField,
  phone: phoneField,
  subject: subjectField,
  message: messageField,
});

export const updateSubmissionSchema = z
  .object({
    status: z.nativeEnum(SubmissionStatus).optional(),
    restore: restoreField,
  })
  .refine((d) => d.status !== undefined || d.restore === true, {
    message: "Provide status and/or restore: true",
  });

export type ContactInput = z.infer<typeof contactSchema>;
export type UpdateSubmissionInput = z.infer<typeof updateSubmissionSchema>;
