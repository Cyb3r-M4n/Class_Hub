import { z } from "zod";

const emailSchema = z.string().trim().toLowerCase().pipe(z.email().max(254));
export const adminUserRoleSchema = z.enum(["ADMIN", "MODERATOR", "DELEGATE", "TEACHER", "STUDENT"]);

export const createInvitationSchema = z.object({ email: emailSchema });

export const createAdminUserSchema = z.object({
  email: emailSchema,
  displayName: z.string().trim().min(1).max(80),
  password: z.string().min(12).max(128),
  role: adminUserRoleSchema,
});

export const acceptInvitationSchema = z.object({
  email: emailSchema,
  displayName: z.string().trim().min(1).max(80),
  password: z.string().min(12).max(128),
  token: z.string().trim().regex(/^[a-f0-9]{64}$/i).transform((token) => token.toLowerCase()),
});

export function getInvitationToken(hash: string): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, "")).get("token");
  return token && /^[a-f0-9]{64}$/i.test(token) ? token.toLowerCase() : null;
}

export function buildInvitationUrl(siteUrl: string, token: string): string {
  if (!/^[a-f0-9]{64}$/i.test(token)) throw new Error("Invalid invitation token.");
  const site = new URL(siteUrl);
  if (!(["https:", "http:"].includes(site.protocol)) || site.username || site.password) {
    throw new Error("Invalid site URL.");
  }
  const invitation = new URL("/inscription", site.origin);
  invitation.hash = new URLSearchParams({ token: token.toLowerCase() }).toString();
  return invitation.toString();
}
