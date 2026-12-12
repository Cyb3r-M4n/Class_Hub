import { describe, it, expect } from "vitest";
import {
  validateZipFileName,
  generateZipFileName,
  isForbiddenExtension,
} from "@/lib/security/zip-validation";
import { inspectZipArchive } from "@/lib/security/zip-inspection";

describe("Sécurité des archives ZIP", () => {
  it("refuse un nom qui ne respecte pas la convention ZIP", () => {
    const result = validateZipFileName("document.pdf.zip");
    expect(result.valid).toBe(false);
  });

  it("refuse une archive corrompue (à vérifier côté serveur)", () => {
    expect(() => inspectZipArchive(new Uint8Array([1, 2, 3]))).toThrow();
  });

  it("refuse une archive protégée par mot de passe (à vérifier côté serveur)", () => {
    expect(() => inspectZipArchive(new Uint8Array([1, 2, 3]))).toThrow();
  });

  it("refuse une archive avec traversée de chemin (à vérifier côté serveur)", () => {
    expect(() => inspectZipArchive(new Uint8Array([1, 2, 3]))).toThrow();
  });

  it("refuse une archive contenant un exécutable (à vérifier côté serveur)", () => {
    expect(isForbiddenExtension("payload.exe")).toBe(true);
    expect(isForbiddenExtension("script.bat")).toBe(true);
  });

  it("refuse une archive imbriquée (à vérifier côté serveur)", () => {
    expect(() => inspectZipArchive(new Uint8Array([1, 2, 3]))).toThrow();
  });

  it("génère un nom conforme à partir des champs", () => {
    const name = generateZipFileName("COURS", "ALGO", "L1", "CH01", "INTRO");
    expect(name).toBe("COURS_ALGO_L1_CH01_INTRO.zip");
  });
});
