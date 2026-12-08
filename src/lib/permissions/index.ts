import { AppRole } from "@/types/auth";

export const ROLE_HIERARCHY: Record<AppRole, number> = {
  STUDENT: 1,
  TEACHER: 2,
  DELEGATE: 3,
  MODERATOR: 4,
  ADMIN: 5,
};

export function canAccessRole(userRole: AppRole, requiredRole: AppRole): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

export function canManageRole(actorRole: AppRole, targetRole: AppRole): boolean {
  return actorRole === 'ADMIN' || ROLE_HIERARCHY[actorRole] > ROLE_HIERARCHY[targetRole];
}

export const ROLE_LABELS: Record<AppRole, string> = {
  STUDENT: 'Étudiant',
  DELEGATE: 'Délégué',
  MODERATOR: 'Modérateur',
  TEACHER: 'Enseignant',
  ADMIN: 'Administrateur',
};

export const ROLE_DESCRIPTIONS: Record<AppRole, string> = {
  STUDENT: 'Consulte les ressources, participe au forum et suit ses demandes.',
  DELEGATE: "Publie des annonces autorisées et suit les préoccupations de son mandat.",
  MODERATOR: 'Examine les signalements et modère les discussions.',
  TEACHER: 'Publie et gère les ressources pédagogiques de ses matières.',
  ADMIN: 'Gère les utilisateurs, rôles, contenus et paramètres de la plateforme.',
};
