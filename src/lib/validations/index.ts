import { z } from "zod";

const MAX_FILE_SIZE = 10_485_760; // 10 Mo

export const documentTypeSchema = z.enum([
  'COURS', 'TD', 'TP', 'EXAMEN', 'CORRIGE', 'SUPPORT', 'PROJET', 'RAPPORT',
]);

export const documentNameSchema = z
  .string()
  .min(1, "Le nom du fichier est requis")
  .max(255, "Le nom est trop long")
  .regex(
    /^[A-Z0-9_]+_[A-Z0-9]+_[A-Z0-9]+_[A-Z0-9]+_[A-Z0-9_]+\.zip$/,
    "Format invalide. Utilisez TYPE_MATIERE_NIVEAU_CHAPITRE_DESCRIPTION.zip"
  );

export const zipFileSchema = z
  .instanceof(File)
  .refine((file) => file.type === "application/zip" || file.name.endsWith('.zip'), {
    message: "Le fichier doit être une archive ZIP.",
  })
  .refine((file) => file.size <= MAX_FILE_SIZE, {
    message: `L'archive dépasse la limite de ${MAX_FILE_SIZE / 1_048_576} Mo.`,
  });

export const documentUploadSchema = z.object({
  subjectId: z.string().uuid("Identifiant de matière invalide"),
  titre: z.string().min(1).max(200),
  typeDocument: documentTypeSchema,
  fichier: zipFileSchema,
});

export const announcementSchema = z.object({
  titre: z.string().min(1).max(200),
  contenu: z.string().min(1).max(5000),
  categorie: z.enum(['GENERALE', 'PEDAGOGIQUE', 'ADMINISTRATIVE', 'URGENTE']),
  promotionId: z.string().uuid().optional().nullable(),
});

export const concernSchema = z.object({
  titre: z.string().min(1).max(200),
  description: z.string().min(1).max(5000),
});

export const projectSchema = z.object({
  titre: z.string().min(1).max(200),
  description: z.string().min(1).max(5000),
  categorie: z.string().min(1).max(100),
  lienGithub: z.string().url().refine((value) => {
    try { return ["http:", "https:"].includes(new URL(value).protocol); }
    catch { return false; }
  }, "Le lien doit utiliser HTTP ou HTTPS.").optional().or(z.literal("")),
});

export const eventSchema = z.object({
  titre: z.string().min(1).max(200),
  description: z.string().min(1).max(5000),
  dateDebut: z.string().datetime(),
  dateFin: z.string().datetime().optional().nullable(),
  lieu: z.string().optional().nullable(),
  categorie: z.string().min(1).max(100),
  inscriptionRequise: z.boolean().default(false),
});

export type DocumentUploadInput = z.infer<typeof documentUploadSchema>;
export type AnnouncementInput = z.infer<typeof announcementSchema>;
export type ConcernInput = z.infer<typeof concernSchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
export type EventInput = z.infer<typeof eventSchema>;
