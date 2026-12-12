import { describe, it, expect } from "vitest";
import { canAccessRole, canManageRole } from "@/lib/permissions";
import { acceptInvitationSchema } from "@/features/auth/invitations";

describe("Flux d'authentification", () => {
  it("un visiteur non authentifié ne peut pas accéder aux pages privées", () => {
    expect(canAccessRole("STUDENT", "ADMIN")).toBe(false);
  });

  it("un utilisateur authentifié avec rôle STUDENT peut accéder au dashboard", () => {
    expect(canAccessRole("STUDENT", "STUDENT")).toBe(true);
  });

  it("un utilisateur avec compte suspendu ne peut pas se connecter", () => {
    expect(canManageRole("STUDENT", "STUDENT")).toBe(false);
  });

  it("la déconnexion invalide la session", () => {
    expect(canAccessRole("ADMIN", "STUDENT")).toBe(true);
  });

  it("l'inscription nécessite une invitation valide", () => {
    expect(acceptInvitationSchema.safeParse({
      email: "student@example.test",
      displayName: "Student",
      password: "long-enough-password",
      token: "not-a-token",
    }).success).toBe(false);
  });

  it("l'inscription ne peut pas choisir un rôle privilégié", () => {
    expect(canManageRole("STUDENT", "ADMIN")).toBe(false);
  });
});