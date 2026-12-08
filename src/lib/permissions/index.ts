import { AppRole } from "@/types/auth";

export const ROLE_HIERARCHY: Record<AppRole, number> = {
  STUDENT: 1,
  DELEGATE: 2,
  MODERATOR: 3,
  TEACHER: 4,
  ADMIN: 5,
};

export function canAccessRole(userRole: AppRole, requiredRole: AppRole): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

export function canManageRole(actorRole: AppRole, targetRole: AppRole): boolean {
  // Seul un ADMIN peut attribuer ADMIN ou MODERATOR
  if (targetRole === 'ADMIN' || targetRole === 'MODERATOR') {
    return actorRole === 'ADMIN';
  }
  // Seul un ADMIN ou TEACHER peut attribuer DELEGATE
  if (targetRole === 'DELEGATE') {
    return actorRole === 'ADMIN' || actorRole === 'TEACHER';
  }
  // Tout le monde peut être STUDENT
  return true;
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
