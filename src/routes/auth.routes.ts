import { Router } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import {
  newRefreshJti,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../lib/jwt.js";
import { HttpError } from "../lib/httpError.js";
import {
  loginBodySchema,
  logoutBodySchema,
  refreshBodySchema,
  registerBodySchema,
} from "../validation/auth.schemas.js";

const router = Router();

function refreshExpiryFromToken(token: string): Date {
  const decoded = jwt.decode(token) as { exp?: number } | null;
  if (!decoded?.exp) {
    return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  }
  return new Date(decoded.exp * 1000);
}

async function issueTokens(userId: string) {
  const jti = newRefreshJti();
  const refreshToken = signRefreshToken(userId, jti);
  const expiresAt = refreshExpiryFromToken(refreshToken);
  await prisma.refreshToken.create({
    data: { jti, userId, expiresAt },
  });
  const accessToken = signAccessToken(userId);
  return { accessToken, refreshToken };
}

router.post("/register", async (req, res, next) => {
  try {
    const body = registerBodySchema.parse(req.body);
    const passwordHash = await hashPassword(body.password);
    const user = await prisma.user.create({
      data: {
        email: body.email.toLowerCase(),
        username: body.username,
        passwordHash,
      },
    });
    const tokens = await issueTokens(user.id);
    res.status(201).json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  } catch (e) {
    next(e);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const body = loginBodySchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { username: body.username },
    });
    if (!user) {
      throw new HttpError(401, "Invalid username or password");
    }
    const ok = await verifyPassword(body.password, user.passwordHash);
    if (!ok) {
      throw new HttpError(401, "Invalid username or password");
    }
    const tokens = await issueTokens(user.id);
    res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  } catch (e) {
    next(e);
  }
});

router.post("/refresh", async (req, res, next) => {
  try {
    const body = refreshBodySchema.parse(req.body);
    let payload;
    try {
      payload = verifyRefreshToken(body.refreshToken);
    } catch {
      throw new HttpError(401, "Invalid or expired refresh token");
    }

    const existing = await prisma.refreshToken.findUnique({
      where: { jti: payload.jti },
    });
    if (!existing || existing.userId !== payload.sub) {
      throw new HttpError(401, "Invalid or expired refresh token");
    }
    if (existing.expiresAt.getTime() < Date.now()) {
      await prisma.refreshToken.deleteMany({ where: { jti: payload.jti } });
      throw new HttpError(401, "Refresh token expired");
    }

    await prisma.refreshToken.delete({ where: { jti: payload.jti } });

    const newJti = newRefreshJti();
    const refreshToken = signRefreshToken(payload.sub, newJti);
    const expiresAt = refreshExpiryFromToken(refreshToken);
    await prisma.refreshToken.create({
      data: { jti: newJti, userId: payload.sub, expiresAt },
    });

    const accessToken = signAccessToken(payload.sub);
    res.json({ accessToken, refreshToken });
  } catch (e) {
    next(e);
  }
});

router.post("/logout", async (req, res, next) => {
  try {
    const body = logoutBodySchema.parse(req.body);
    let payload;
    try {
      payload = verifyRefreshToken(body.refreshToken);
    } catch {
      throw new HttpError(401, "Invalid refresh token");
    }
    await prisma.refreshToken.deleteMany({
      where: { jti: payload.jti, userId: payload.sub },
    });
    res.status(204).send();
  } catch (e) {
    next(e);
  }
});

export default router;
