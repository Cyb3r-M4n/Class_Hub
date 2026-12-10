export const ZIP_LIMITS = {
  MAX_ARCHIVE_SIZE: 10_485_760, // 10 Mo
  MAX_EXTRACTED_TOTAL: 104_857_600, // 100 Mo
  MAX_EXTRACTED_PER_FILE: 26_214_400, // 25 Mo
  MAX_ENTRIES: 500,
  MAX_DEPTH: 8,
  ALLOWED_EXTENSIONS: [
    '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx',
    '.txt', '.md', '.json',
    '.png', '.jpg', '.jpeg', '.webp',
    '.mp4', '.mp3', '.wav',
  ],
  FORBIDDEN_EXTENSIONS: [
    '.exe', '.bat', '.cmd', '.sh', '.ps1', '.vbs', '.js', '.ts', '.html', '.css', '.svg', '.jar',
    '.com', '.scr', '.dll', '.so', '.dylib',
  ],
} as const;

export interface ZipValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateZipFileName(fileName: string): { valid: boolean; error?: string } {
  if (!/\.zip$/i.test(fileName)) {
    return { valid: false, error: "Le fichier doit avoir l'extension .zip" };
  }
  return { valid: true };
}

export function validateZipSize(file: File): { valid: boolean; error?: string } {
  if (file.size > ZIP_LIMITS.MAX_ARCHIVE_SIZE) {
    return {
      valid: false,
      error: `L'archive dépasse la limite de ${ZIP_LIMITS.MAX_ARCHIVE_SIZE / 1_048_576} Mo`,
    };
  }
  return { valid: true };
}

export function isForbiddenExtension(fileName: string): boolean {
  const ext = fileName.toLowerCase().substring(fileName.lastIndexOf('.'));
  return (ZIP_LIMITS.FORBIDDEN_EXTENSIONS as readonly string[]).includes(ext);
}