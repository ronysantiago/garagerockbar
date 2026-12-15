import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const ADMIN_SESSION_COOKIE = "grb_admin_session";
export const ADMIN_SESSION_SECONDS = 60 * 60 * 12;

export type AdminSession = { id: "garage-admin"; username: string; email: string };

function configuredUsername() {
  return (process.env.ADMIN_USERNAME || "garage").trim();
}

function configuredPassword() {
  return process.env.ADMIN_PASSWORD || "rockbar";
}

function sessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Debes configurar ADMIN_SESSION_SECRET en el entorno de producción.");
  }
  return "garage-rock-bar-local-development-secret-change-before-production";
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function validateAdminCredentials(username: string, password: string) {
  return safeEqual(username, configuredUsername()) && safeEqual(password, configuredPassword());
}

export function createAdminSessionToken() {
  const expiresAt = Math.floor(Date.now() / 1000) + ADMIN_SESSION_SECONDS;
  const message = `${configuredUsername()}:${expiresAt}`;
  const signature = createHmac("sha256", sessionSecret()).update(message).digest("base64url");
  return `${expiresAt}.${signature}`;
}

export function verifyAdminSessionToken(token: string | undefined | null) {
  if (!token) return false;
  const [expiresRaw, suppliedSignature, extra] = token.split(".");
  if (!expiresRaw || !suppliedSignature || extra !== undefined) return false;
  const expiresAt = Number(expiresRaw);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= Math.floor(Date.now() / 1000)) return false;
  try {
    const message = `${configuredUsername()}:${expiresAt}`;
    const expectedSignature = createHmac("sha256", sessionSecret()).update(message).digest("base64url");
    return safeEqual(suppliedSignature, expectedSignature);
  } catch {
    return false;
  }
}

export async function getAdminUser(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!verifyAdminSessionToken(token)) return null;
  const username = configuredUsername();
  return { id: "garage-admin", username, email: username };
}

export async function requireAdmin() {
  const user = await getAdminUser();
  if (!user) redirect("/admin/login");
  return user;
}
