import { randomBytes } from "crypto";

/**
 * Public verification code for the school Verify page.
 * One token only (not year + number) so it is easy to copy and not confused
 * with the staff Certificate number (e.g. PSM-2233).
 *
 * Example: SMP-A3F91C
 */
export function generateVerificationCode(prefix = "SMP"): string {
  const token = randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${token}`;
}
