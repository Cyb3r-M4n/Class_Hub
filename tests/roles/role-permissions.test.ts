import { describe, it, expect } from "vitest";
import { canAccessRole, canManageRole, ROLE_HIERARCHY } from "@/lib/permissions";

describe("Hiérarchie des rôles", () => {
  it("définit une hiérarchie croissante", () => {
    expect(ROLE_HIERARCHY.STUDENT).toBeLessThan(ROLE_HIERARCHY.TEACHER);
    expect(ROLE_HIERARCHY.TEACHER).toBeLessThan(ROLE_HIERARCHY.DELEGATE);
    expect(ROLE_HIERARCHY.DELEGATE).toBeLessThan(ROLE_HIERARCHY.MODERATOR);
    expect(ROLE_HIERARCHY.MODERATOR).toBeLessThan(ROLE_HIERARCHY.ADMIN);
  });
});

describe("canAccessRole", () => {
  it("un étudiant ne peut pas accéder aux fonctions admin", () => {
    expect(canAccessRole("STUDENT", "ADMIN")).toBe(false);
  });

  it("un admin peut accéder aux fonctions étudiant", () => {
    expect(canAccessRole("ADMIN", "STUDENT")).toBe(true);
  });

  it("un délégué peut accéder aux fonctions étudiant", () => {
    expect(canAccessRole("DELEGATE", "STUDENT")).toBe(true);
  });

  it("un modérateur ne peut pas accéder aux fonctions admin", () => {
    expect(canAccessRole("MODERATOR", "ADMIN")).toBe(false);
  });
});

describe("canManageRole", () => {
  it("un étudiant ne peut pas attribuer un rôle privilégié", () => {
    expect(canManageRole("STUDENT", "ADMIN")).toBe(false);
    expect(canManageRole("STUDENT", "MODERATOR")).toBe(false);
    expect(canManageRole("STUDENT", "DELEGATE")).toBe(false);
  });

  it("un délégué ne peut pas attribuer un rôle admin", () => {
    expect(canManageRole("DELEGATE", "ADMIN")).toBe(false);
  });

  it("un admin peut attribuer n'importe quel rôle", () => {
    expect(canManageRole("ADMIN", "ADMIN")).toBe(true);
    expect(canManageRole("ADMIN", "MODERATOR")).toBe(true);
    expect(canManageRole("ADMIN", "DELEGATE")).toBe(true);
    expect(canManageRole("ADMIN", "STUDENT")).toBe(true);
  });

  it("un modérateur peut gérer les rôles inférieurs, mais pas les rôles égaux ou supérieurs", () => {
    expect(canManageRole("MODERATOR", "DELEGATE")).toBe(true);
    expect(canManageRole("MODERATOR", "TEACHER")).toBe(true);
    expect(canManageRole("MODERATOR", "MODERATOR")).toBe(false);
    expect(canManageRole("DELEGATE", "MODERATOR")).toBe(false);
  });

  it("un enseignant ne peut pas attribuer un rôle supérieur", () => {
    expect(canManageRole("TEACHER", "DELEGATE")).toBe(false);
    expect(canManageRole("TEACHER", "ADMIN")).toBe(false);
  });
});
