import { Router } from "express";
import type { TaskPriority, TaskStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { HttpError } from "../lib/httpError.js";
import {
  apiPriorityToDb,
  apiStatusToDb,
  taskToApi,
} from "../mappers/task.mapper.js";
import {
  createTaskBodySchema,
  listTasksQuerySchema,
  patchTaskBodySchema,
} from "../validation/task.schemas.js";
import { paramId } from "../lib/routeParams.js";

const router = Router();

router.use(requireAuth);

function mapCreateStatus(
  s: "Todo" | "In Progress" | "Completed" | undefined,
): TaskStatus {
  if (!s) return "TODO";
  const m = apiStatusToDb(s);
  if (!m) throw new HttpError(400, "Invalid status");
  return m;
}

function mapCreatePriority(
  p: "Low" | "Medium" | "High" | undefined,
): TaskPriority {
  if (!p) return "MEDIUM";
  const m = apiPriorityToDb(p);
  if (!m) throw new HttpError(400, "Invalid priority");
  return m;
}

router.get("/", async (req: AuthedRequest, res, next) => {
  try {
    const userId = req.userId!;
    const q = listTasksQuerySchema.parse(req.query);

    const statusDb = q.status ? apiStatusToDb(q.status) : undefined;
    if (q.status && !statusDb) {
      throw new HttpError(400, "Invalid status filter");
    }
    const priorityDb = q.priority ? apiPriorityToDb(q.priority) : undefined;
    if (q.priority && !priorityDb) {
      throw new HttpError(400, "Invalid priority filter");
    }

    const where = {
      userId,
      ...(statusDb ? { status: statusDb } : {}),
      ...(priorityDb ? { priority: priorityDb } : {}),
      ...(q.search
        ? {
            title: {
              contains: q.search,
            },
          }
        : {}),
    };

    const [total, rows] = await prisma.$transaction([
      prisma.task.count({ where }),
      prisma.task.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip: (q.page - 1) * q.pageSize,
        take: q.pageSize,
      }),
    ]);

    res.json({
      data: rows.map(taskToApi),
      meta: {
        page: q.page,
        pageSize: q.pageSize,
        total,
        totalPages: Math.ceil(total / q.pageSize) || 0,
      },
    });
  } catch (e) {
    next(e);
  }
});

router.post("/", async (req: AuthedRequest, res, next) => {
  try {
    const userId = req.userId!;
    const body = createTaskBodySchema.parse(req.body);
    const task = await prisma.task.create({
      data: {
        userId,
        title: body.title.trim(),
        status: mapCreateStatus(body.status),
        priority: mapCreatePriority(body.priority),
      },
    });
    res.status(201).json({ task: taskToApi(task) });
  } catch (e) {
    next(e);
  }
});

router.get("/:id", async (req: AuthedRequest, res, next) => {
  try {
    const userId = req.userId!;
    const id = paramId(req.params);
    const task = await prisma.task.findFirst({
      where: { id, userId },
    });
    if (!task) {
      throw new HttpError(404, "Task not found");
    }
    res.json(taskToApi(task));
  } catch (e) {
    next(e);
  }
});

router.patch("/:id/toggle", async (req: AuthedRequest, res, next) => {
  try {
    const userId = req.userId!;
    const id = paramId(req.params);
    const existing = await prisma.task.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new HttpError(404, "Task not found");
    }
    const nextStatus: TaskStatus =
      existing.status === "DONE" ? "TODO" : "DONE";
    const task = await prisma.task.update({
      where: { id: existing.id },
      data: { status: nextStatus },
    });
    res.json(taskToApi(task));
  } catch (e) {
    next(e);
  }
});

router.patch("/:id", async (req: AuthedRequest, res, next) => {
  try {
    const userId = req.userId!;
    const id = paramId(req.params);
    const body = patchTaskBodySchema.parse(req.body);
    const existing = await prisma.task.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new HttpError(404, "Task not found");
    }

    const statusDb = body.status ? apiStatusToDb(body.status) : undefined;
    if (body.status && !statusDb) {
      throw new HttpError(400, "Invalid status");
    }
    const priorityDb = body.priority ? apiPriorityToDb(body.priority) : undefined;
    if (body.priority && !priorityDb) {
      throw new HttpError(400, "Invalid priority");
    }

    const task = await prisma.task.update({
      where: { id: existing.id },
      data: {
        ...(body.title !== undefined ? { title: body.title.trim() } : {}),
        ...(statusDb ? { status: statusDb } : {}),
        ...(priorityDb ? { priority: priorityDb } : {}),
      },
    });
    res.json(taskToApi(task));
  } catch (e) {
    next(e);
  }
});

router.delete("/:id", async (req: AuthedRequest, res, next) => {
  try {
    const userId = req.userId!;
    const id = paramId(req.params);
    const existing = await prisma.task.findFirst({
      where: { id, userId },
    });
    if (!existing) {
      throw new HttpError(404, "Task not found");
    }
    await prisma.task.delete({ where: { id: existing.id } });
    res.status(204).send();
  } catch (e) {
    next(e);
  }
});

export default router;
