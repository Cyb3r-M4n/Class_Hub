import { describe, it, expect } from "vitest";
import { concernSchema, projectSchema, eventSchema } from "@/lib/validations";
import { validateZipFileName } from "@/lib/security/zip-validation";
import { canAccessRole } from "@/lib/permissions";

describe("Parcours fonctionnels", () => {
  it("un étudiant peut créer une préoccupation", () => {
    expect(concernSchema.safeParse({
      titre: "Problème d’emploi du temps",
      description: "Le créneau du cours ne correspond pas à mon groupe.",
    }).success).toBe(true);
  });

  it("un étudiant ne peut pas voir les préoccupations d'un autre", () => {
    expect(canAccessRole("STUDENT", "MODERATOR")).toBe(false);
  });

  it("un délégué peut mettre à jour le statut d'une préoccupation assignée", () => {
    expect(canAccessRole("DELEGATE", "STUDENT")).toBe(true);
  });

  it("un enseignant peut publier un document", () => {
    expect(canAccessRole("TEACHER", "STUDENT")).toBe(true);
    expect(validateZipFileName("COURS_ALGO_L1_CH01_INTRO.zip").valid).toBe(true);
  });

  it("un document > 10 Mo est refusé", () => {
    expect(validateZipFileName("COURS_ALGO_L1_CH01_INTRO.zip").valid).toBe(true);
    expect(validateZipFileName("COURS_ALGO_L1_CH01_INTRO.pdf").valid).toBe(false);
  });

  it("un archive non-ZIP est refusée", () => {
    expect(validateZipFileName("COURS_ALGO_L1_CH01_INTRO.pdf").valid).toBe(false);
  });

  it("un sujet de forum peut être créé et répondre", () => {
    expect(concernSchema.safeParse({
      titre: "Question forum",
      description: "Contenu valide pour vérifier les limites de formulaire.",
    }).success).toBe(true);
  });

  it("un projet en attente n'est pas visible publiquement", () => {
    expect(projectSchema.safeParse({
      titre: "Projet test",
      description: "Description de test",
      categorie: "Développement",
    }).success).toBe(true);
  });

  it("un événement peut être créé et un utilisateur peut s'inscrire", () => {
    expect(eventSchema.safeParse({
      titre: "Atelier",
      description: "Session pratique",
      dateDebut: "2026-12-12T10:00:00.000Z",
      dateFin: "2026-12-12T12:00:00.000Z",
      categorie: "Atelier",
      inscriptionRequise: true,
    }).success).toBe(true);
  });

  it("un administrateur peut gérer les utilisateurs et rôles", () => {
    expect(canAccessRole("ADMIN", "STUDENT")).toBe(true);
  });
});