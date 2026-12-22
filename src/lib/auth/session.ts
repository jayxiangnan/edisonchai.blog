import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE = "edison_admin";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

function secret() {
  return process.env.ADMIN_PASSWORD;
}

function sign(value: string) {
  const s = secret();
  if (!s) return "";
  return crypto.createHmac("sha256", s).update(value).digest("hex");
}

export function isAdminConfigured() {
  return Boolean(secret());
}

export function createSessionToken() {
  const payload = String(Date.now());
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined) {
  if (!token || !secret()) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = sign(payload);
  if (sig.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  const issued = Number(payload);
  const age = Date.now() - issued;
  return Number.isSafeInteger(issued) && age >= 0 && age < SESSION_MAX_AGE * 1000;
}

export async function isAuthenticated() {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_MAX_AGE,
};
