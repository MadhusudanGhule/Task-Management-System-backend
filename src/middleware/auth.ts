import type { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../lib/jwt.js";
import { HttpError } from "../lib/httpError.js";

export type AuthedRequest = Request & { userId?: string };

export function requireAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new HttpError(401, "Missing or invalid Authorization header");
    }
    const token = header.slice("Bearer ".length).trim();
    if (!token) {
      throw new HttpError(401, "Missing access token");
    }
    const payload = verifyAccessToken(token);
    req.userId = payload.sub;
    next();
  } catch (e) {
    if (e instanceof HttpError) {
      next(e);
      return;
    }
    next(new HttpError(401, "Invalid or expired access token"));
  }
}
