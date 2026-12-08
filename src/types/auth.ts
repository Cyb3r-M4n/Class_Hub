export const APP_ROLES = [
  "ADMIN",
  "MODERATOR",
  "DELEGATE",
  "TEACHER",
  "STUDENT",
] as const;

export type AppRole = (typeof APP_ROLES)[number];

export interface ClassHubUser {
  id: string;
  displayName: string;
  role: AppRole;
}
