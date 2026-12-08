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
  if (!fileName.endsWith('.zip')) {
    return { valid: false, error: "Le fichier doit avoir l'extension .zip" };
  }

  const baseName = fileName.replace(/\.zip$/i, '');
  const parts = baseName.split('_');

  if (parts.length !== 5) {
    return {
      valid: false,
      error: "Format invalide. Attendu: TYPE_MATIERE_NIVEAU_CHAPITRE_DESCRIPTION.zip",
    };
  }

  const [type, matiere, niveau, chapitre, description] = parts;

  const validTypes = [
    'COURS', 'TD', 'TP', 'EXAMEN', 'CORRIGE', 'SUPPORT', 'PROJET', 'RAPPORT',
  ];

  if (!validTypes.includes(type)) {
    return {
      valid: false,
      error: `Type invalide '${type}'. Types autorisés: ${validTypes.join(', ')}`,
    };
  }

  const codeRegex = /^[A-Z0-9]+$/;
  if (!codeRegex.test(matiere)) {
    return { valid: false, error: "La matière doit contenir uniquement des lettres majuscules et chiffres" };
  }
  if (!codeRegex.test(niveau)) {
    return { valid: false, error: "Le niveau doit contenir uniquement des lettres majuscules et chiffres" };
  }
  if (!/^CH\d+$/.test(chapitre)) {
    return { valid: false, error: "Le chapitre doit être au format CHXX (ex: CH01)" };
  }
  if (!/^[A-Z0-9]+$/.test(description)) {
    return { valid: false, error: "La description doit contenir uniquement des lettres majuscules et chiffres" };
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

export function generateZipFileName(
  type: string,
  matiere: string,
  niveau: string,
  chapitre: string,
  description: string
): string {
  const normalize = (value: string) => {
    const normalized = value
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/-/g, '')
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 20);
    return normalized.replace(/_+$/g, '');
  };

  return `${normalize(type)}_${normalize(matiere)}_${normalize(niveau)}_${normalize(chapitre)}_${normalize(description)}.zip`;
}

export function isForbiddenExtension(fileName: string): boolean {
  const ext = fileName.toLowerCase().substring(fileName.lastIndexOf('.'));
  return (ZIP_LIMITS.FORBIDDEN_EXTENSIONS as readonly string[]).includes(ext);
}
