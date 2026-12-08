import { describe, it, expect } from "vitest";
import {
  documentNameSchema,
  zipFileSchema,
  documentUploadSchema,
  announcementSchema,
  concernSchema,
  projectSchema,
  eventSchema,
} from "@/lib/validations";
import {
  validateZipFileName,
  validateZipSize,
  generateZipFileName,
  isForbiddenExtension,
} from "@/lib/security/zip-validation";

describe("Validation du nom de fichier ZIP", () => {
  it("accepte un nom conforme", () => {
    const result = validateZipFileName("COURS_ALGO_L1_CH01_INTRO.zip");
    expect(result.valid).toBe(true);
  });

  it("refuse un nom sans extension .zip", () => {
    const result = validateZipFileName("COURS_ALGO_L1_CH01_INTRO.pdf");
    expect(result.valid).toBe(false);
  });

  it("refuse un format avec mauvais nombre de champs", () => {
    const result = validateZipFileName("COURS_ALGO_L1.zip");
    expect(result.valid).toBe(false);
  });

  it("refuse un type invalide", () => {
    const result = validateZipFileName("EXAMEN_ALGO_L1_CH01_INTRO.zip");
    // EXAMEN est valide
    expect(result.valid).toBe(true);

    const result2 = validateZipFileName("TYPE_INCONNU_ALGO_L1_CH01_INTRO.zip");
    expect(result2.valid).toBe(false);
  });

  it("refuse des caractères spéciaux", () => {
    const result = validateZipFileName("COURS_ALGO_L1_CH01_INTRO!.zip");
    expect(result.valid).toBe(false);
  });
});

describe("Génération de nom de fichier ZIP", () => {
  it("génère un nom conforme", () => {
    const name = generateZipFileName("COURS", "Algo", "L1", "CH01", "Intro");
    expect(name).toBe("COURS_ALGO_L1_CH01_INTRO.zip");
  });

  it("normalise les caractères spéciaux", () => {
    const name = generateZipFileName("Cours", "Algo & Co", "L1", "CH-01", "Intro!");
    expect(name).toBe("COURS_ALGO_CO_L1_CH01_INTRO.zip");
  });
});

describe("Validation de la taille ZIP", () => {
  it("refuse un fichier > 10 Mo", () => {
    const file = new File(["x".repeat(11 * 1024 * 1024)], "test.zip", {
      type: "application/zip",
    });
    const result = validateZipSize(file);
    expect(result.valid).toBe(false);
  });

  it("accepte un fichier <= 10 Mo", () => {
    const file = new File(["x".repeat(5 * 1024 * 1024)], "test.zip", {
      type: "application/zip",
    });
    const result = validateZipSize(file);
    expect(result.valid).toBe(true);
  });
});

describe("Détection des extensions interdites", () => {
  it("détecte un exécutable", () => {
    expect(isForbiddenExtension("malware.exe")).toBe(true);
    expect(isForbiddenExtension("script.bat")).toBe(true);
    expect(isForbiddenExtension("shell.sh")).toBe(true);
  });

  it("autorise un document", () => {
    expect(isForbiddenExtension("document.pdf")).toBe(false);
  });
});

describe("Zod - documentNameSchema", () => {
  it("accepte un nom valide", () => {
    expect(() => documentNameSchema.parse("COURS_ALGO_L1_CH01_INTRO.zip")).not.toThrow();
  });

  it("refuse un nom sans .zip", () => {
    expect(() => documentNameSchema.parse("test.pdf")).toThrow();
  });
});

describe("Zod - announcementSchema", () => {
  it("accepte une annonce valide", () => {
    expect(() =>
      announcementSchema.parse({
        titre: "Test",
        contenu: "Contenu",
        categorie: "GENERALE",
      })
    ).not.toThrow();
  });

  it("refuse un titre trop long", () => {
    expect(() =>
      announcementSchema.parse({
        titre: "x".repeat(201),
        contenu: "Contenu",
        categorie: "GENERALE",
      })
    ).toThrow();
  });
});

describe("Zod - concernSchema", () => {
  it("accepte une préoccupation valide", () => {
    expect(() =>
      concernSchema.parse({ titre: "Test", description: "Desc" })
    ).not.toThrow();
  });
});

describe("Zod - projectSchema", () => {
  it("accepte un projet valide", () => {
    expect(() =>
      projectSchema.parse({ titre: "Projet", description: "Desc", categorie: "Web" })
    ).not.toThrow();
  });
});

describe("Zod - eventSchema", () => {
  it("accepte un événement valide", () => {
    expect(() =>
      eventSchema.parse({
        titre: "Événement",
        description: "Desc",
        dateDebut: "2026-12-01T10:00:00Z",
        categorie: "Examen",
      })
    ).not.toThrow();
  });
});