import { timingSafeEqual } from "node:crypto";
import { parse } from "cookie";
import { jwtVerify, SignJWT } from "jose";
import type { Request, Response } from "express";
import { ENV } from "./_core/env";

export const KITCHEN_COOKIE_NAME = "messmate-kitchen";
const SESSION_TTL_SECONDS = 60 * 60 * 8;
const MAX_FAILED_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

const failedAttempts = new Map<string, { count: number; firstAttemptAt: number }>();

function getJwtSecret() {
  if (!ENV.cookieSecret) {
    throw new Error("JWT_SECRET must be configured for kitchen authentication");
  }
  return new TextEncoder().encode(ENV.cookieSecret);
}

function getClientKey(req: Request) {
  const forwarded = req.headers["x-forwarded-for"];
  const forwardedValue = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return forwardedValue?.split(",")[0]?.trim() || req.ip || "unknown";
}

function isRateLimited(req: Request) {
  const key = getClientKey(req);
  const entry = failedAttempts.get(key);
  if (!entry) return false;
  if (Date.now() - entry.firstAttemptAt > RATE_LIMIT_WINDOW_MS) {
    failedAttempts.delete(key);
    return false;
  }
  return entry.count >= MAX_FAILED_ATTEMPTS;
}

function recordFailedAttempt(req: Request) {
  const key = getClientKey(req);
  const existing = failedAttempts.get(key);
  const now = Date.now();
  if (!existing || now - existing.firstAttemptAt > RATE_LIMIT_WINDOW_MS) {
    failedAttempts.set(key, { count: 1, firstAttemptAt: now });
    return;
  }
  existing.count += 1;
}

function clearFailedAttempts(req: Request) {
  failedAttempts.delete(getClientKey(req));
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) return false;
  return timingSafeEqual(leftBuffer, rightBuffer);
}

export function verifyKitchenCredentials(username: string, password: string, req: Request) {
  if (isRateLimited(req)) return false;
  const isValid = safeEqual(username, ENV.kitchenUsername) && safeEqual(password, ENV.kitchenPassword);
  if (isValid) clearFailedAttempts(req);
  else recordFailedAttempt(req);
  return isValid;
}

export async function createKitchenSession(res: Response, req: Request) {
  const token = await new SignJWT({ kind: "kitchen", role: "kitchen" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getJwtSecret());

  res.cookie(KITCHEN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: req.protocol === "https" || req.headers["x-forwarded-proto"] === "https",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS * 1000,
  });
}

export function clearKitchenSession(res: Response, req: Request) {
  res.clearCookie(KITCHEN_COOKIE_NAME, {
    httpOnly: true,
    secure: req.protocol === "https" || req.headers["x-forwarded-proto"] === "https",
    sameSite: "lax",
    path: "/",
  });
}

export async function hasKitchenSession(req: Request) {
  const header = req.headers.cookie;
  if (!header) return false;
  const token = parse(header)[KITCHEN_COOKIE_NAME];
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    return payload.kind === "kitchen" && payload.role === "kitchen";
  } catch {
    return false;
  }
}
