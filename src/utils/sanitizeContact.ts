/** Strip control chars / null bytes that can break logs, DB clients, or UIs. */
export function stripControlChars(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

/** Remove HTML/script tags so stored text stays plain (admin UI renders as text). */
export function stripHtmlTags(value: string): string {
  return value
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/on\w+\s*=\s*(['"]).*?\1/gi, "")
    .replace(/<\/?[^>]+>/g, "");
}

export function sanitizePlainText(value: string): string {
  return stripHtmlTags(stripControlChars(value)).trim().replace(/\s+/g, " ");
}

/** Keep newlines in messages; collapse only horizontal runs of spaces/tabs. */
export function sanitizeMultiline(value: string): string {
  return stripHtmlTags(stripControlChars(value))
    .replace(/[^\S\n]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}
