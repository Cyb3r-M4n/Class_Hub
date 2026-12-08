import { describe, expect, it } from "vitest";
import { acceptInvitationSchema, buildInvitationUrl, createInvitationSchema, getInvitationToken } from "@/features/auth/invitations";

const token = "a".repeat(64);

describe("private account invitations", () => {
  it("normalizes the target email and requires a valid address", () => {
    expect(createInvitationSchema.parse({ email: "  Member@Example.com " }).email).toBe("member@example.com");
    expect(createInvitationSchema.safeParse({ email: "not-an-email" }).success).toBe(false);
  });

  it("requires a valid token, display name, and strong password to accept", () => {
    const valid = { email: "member@example.com", displayName: "Member", password: "a-secure-password", token };
    expect(acceptInvitationSchema.safeParse(valid).success).toBe(true);
    expect(acceptInvitationSchema.parse({ ...valid, token: token.toUpperCase() }).token).toBe(token);
    expect(acceptInvitationSchema.safeParse({ ...valid, token: "wrong" }).success).toBe(false);
    expect(acceptInvitationSchema.safeParse({ ...valid, password: "short" }).success).toBe(false);
    expect(acceptInvitationSchema.safeParse({ ...valid, displayName: " " }).success).toBe(false);
  });

  it("puts the bearer token in the fragment, never in the request path or query", () => {
    const link = new URL(buildInvitationUrl("https://classhub.example", token));
    expect(link.pathname).toBe("/inscription");
    expect(link.search).toBe("");
    expect(getInvitationToken(link.hash)).toBe(token);
    expect(getInvitationToken("#token=invalid")).toBeNull();
    expect(() => buildInvitationUrl("javascript:alert(1)", token)).toThrow();
  });
});
