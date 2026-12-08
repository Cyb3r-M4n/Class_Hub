export const APP_ROLES = [
  "STUDENT",
  "DELEGATE",
  "MODERATOR",
  "TEACHER",
  "ADMIN",
] as const;

export type AppRole = (typeof APP_ROLES)[number];

export interface ClassHubUser {
  id: string;
  displayName: string;
  role: AppRole;
}
