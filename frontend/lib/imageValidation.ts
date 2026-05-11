const ACCEPTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export type ImageValidationResult =
  | { ok: true }
  | { ok: false; error: string };

/**
 * Validates an image file for type and size.
 *
 * Accepts: image/jpeg, image/png, image/webp
 * Max size: 10 MB (10,485,760 bytes)
 */
export function validateImageFile(file: File): ImageValidationResult {
  if (!ACCEPTED_MIME_TYPES.has(file.type)) {
    return { ok: false, error: 'Please upload a JPEG, PNG, or WebP image.' };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { ok: false, error: 'Image must be 10 MB or smaller.' };
  }
  return { ok: true };
}
