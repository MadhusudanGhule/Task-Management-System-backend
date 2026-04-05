import type { Task, TaskPriority, TaskStatus } from "@prisma/client";

const statusToApi: Record<TaskStatus, "Todo" | "In Progress" | "Completed"> = {
  TODO: "Todo",
  IN_PROGRESS: "In Progress",
  DONE: "Completed",
};

const priorityToApi: Record<TaskPriority, "Low" | "Medium" | "High"> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

export function taskToApi(task: Task) {
  return {
    id: task.id,
    title: task.title,
    status: statusToApi[task.status],
    priority: priorityToApi[task.priority],
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

export function apiStatusToDb(
  value: string | undefined,
): TaskStatus | undefined {
  if (!value) return undefined;
  const v = value.trim().toLowerCase();
  if (v === "todo") return "TODO";
  if (v === "in progress" || v === "in_progress") return "IN_PROGRESS";
  if (v === "completed" || v === "done") return "DONE";
  return undefined;
}

export function apiPriorityToDb(
  value: string | undefined,
): TaskPriority | undefined {
  if (!value) return undefined;
  const v = value.trim().toLowerCase();
  if (v === "low") return "LOW";
  if (v === "medium") return "MEDIUM";
  if (v === "high") return "HIGH";
  return undefined;
}
