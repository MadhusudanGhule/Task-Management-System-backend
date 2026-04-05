import { z } from "zod";

export const registerBodySchema = z.object({
  username: z.string().min(2).max(64),
  email: z.string().email().max(255),
  password: z.string().min(8).max(128),
});

export const loginBodySchema = z.object({
  username: z.string().min(1).max(64),
  password: z.string().min(1).max(128),
});

export const refreshBodySchema = z.object({
  refreshToken: z.string().min(1),
});

export const logoutBodySchema = z.object({
  refreshToken: z.string().min(1),
});
