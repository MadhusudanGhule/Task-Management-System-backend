import { z } from "zod";

const apiStatus = z.enum(["Todo", "In Progress", "Completed"]);
const apiPriority = z.enum(["Low", "Medium", "High"]);

export const listTasksQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  status: z
    .string()
    .optional()
    .transform((s) => (s === "" ? undefined : s)),
  search: z
    .string()
    .optional()
    .transform((s) => (s === "" ? undefined : s)),
  priority: z
    .string()
    .optional()
    .transform((s) => (s === "" ? undefined : s)),
});

export const createTaskBodySchema = z.object({
  title: z.string().min(1).max(500),
  status: apiStatus.optional(),
  priority: apiPriority.optional(),
});

export const patchTaskBodySchema = z.object({
  title: z.string().min(1).max(500).optional(),
  status: apiStatus.optional(),
  priority: apiPriority.optional(),
});
