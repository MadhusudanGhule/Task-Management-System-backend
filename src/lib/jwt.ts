import jwt, { type SignOptions } from "jsonwebtoken";
import { randomUUID } from "crypto";

export type AccessPayload = { sub: string; type: "access" };
export type RefreshPayload = { sub: string; type: "refresh"; jti: string };

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return v;
}

export function signAccessToken(userId: string): string {
  const secret = requireEnv("JWT_ACCESS_SECRET");
  const expiresIn = process.env.ACCESS_TOKEN_EXPIRES_IN ?? "15m";
  return jwt.sign(
    { sub: userId, type: "access" },
    secret,
    { expiresIn } as SignOptions,
  );
}

export function signRefreshToken(userId: string, jti: string): string {
  const secret = requireEnv("JWT_REFRESH_SECRET");
  const expiresIn = process.env.REFRESH_TOKEN_EXPIRES_IN ?? "7d";
  return jwt.sign(
    { sub: userId, type: "refresh", jti },
    secret,
    { expiresIn } as SignOptions,
  );
}

export function verifyAccessToken(token: string): AccessPayload {
  const secret = requireEnv("JWT_ACCESS_SECRET");
  const decoded = jwt.verify(token, secret) as AccessPayload;
  if (decoded.type !== "access" || !decoded.sub) {
    throw new jwt.JsonWebTokenError("Invalid access token");
  }
  return decoded;
}

export function verifyRefreshToken(token: string): RefreshPayload {
  const secret = requireEnv("JWT_REFRESH_SECRET");
  const decoded = jwt.verify(token, secret) as RefreshPayload;
  if (decoded.type !== "refresh" || !decoded.sub || !decoded.jti) {
    throw new jwt.JsonWebTokenError("Invalid refresh token");
  }
  return decoded;
}

export function newRefreshJti(): string {
  return randomUUID();
}
