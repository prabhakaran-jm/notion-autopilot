export interface Task {
  id: string;
  name: string;
  status: TaskStatus;
  priority: Priority;
  description: string;
  prLink: string | null;
  assignee: string;
  targetRepo: string;
  targetPath: string;
}

export type TaskStatus = "Backlog" | "Ready" | "In Progress" | "In Review" | "Done";
export type Priority = "P0" | "P1" | "P2" | "P3";

export interface GeneratedCode {
  files: GeneratedFile[];
  summary: string;
  prTitle: string;
  prDescription: string;
}

export interface GeneratedFile {
  path: string;
  content: string;
}

export interface PipelineResult {
  task: Task;
  prUrl: string;
  branchName: string;
  filesGenerated: string[];
}

export const TASK_STATUSES: TaskStatus[] = ["Backlog", "Ready", "In Progress", "In Review", "Done"];
export const PRIORITIES: Priority[] = ["P0", "P1", "P2", "P3"];

export const STATUS_COLORS: Record<TaskStatus, string> = {
  Backlog: "gray",
  Ready: "blue",
  "In Progress": "yellow",
  "In Review": "magenta",
  Done: "green",
};

export const PRIORITY_COLORS: Record<Priority, string> = {
  P0: "red",
  P1: "yellow",
  P2: "blue",
  P3: "gray",
};
