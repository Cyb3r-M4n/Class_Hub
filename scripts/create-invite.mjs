import { createHash, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const [adminId, rawEmail] = process.argv.slice(2);
const email = rawEmail?.trim().toLowerCase();
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!adminId || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: npm run invite:create -- <admin-user-uuid> <email>");
  process.exit(2);
}

if (!supabaseUrl || !serviceKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the process environment.");
  process.exit(2);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: administrator, error: adminError } = await supabase
  .from("user_roles")
  .select("user_id")
  .eq("user_id", adminId)
  .eq("role", "ADMIN")
  .maybeSingle();

if (adminError || !administrator) {
  console.error("The supplied user ID is not an administrator.");
  process.exit(1);
}

const token = randomBytes(32).toString("hex");
const tokenHash = createHash("sha256").update(token, "utf8").digest("hex");
const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

const { data: inviteId, error: inviteError } = await supabase.rpc("create_registration_invite", {
  p_email: email,
  p_token_hash: tokenHash,
  p_created_by: adminId,
  p_expires_at: expiresAt,
});

if (inviteError || !inviteId) {
  console.error("Could not create the invitation. Check the email and database setup.");
  process.exit(1);
}

console.log(`Invitation for ${email} (expires ${expiresAt})`);
console.log(`Registration URL: ${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/inscription#token=${token}`);
console.log("Send this URL to the invitee through a private channel. It is shown only once.");
