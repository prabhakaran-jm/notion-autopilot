import chalk from "chalk";
import Table from "cli-table3";
import { getAllTasks } from "../services/notion.js";
import { STATUS_COLORS, PRIORITY_COLORS, type TaskStatus, type Priority } from "../types.js";

function colorStatus(status: string): string {
  const color = STATUS_COLORS[status as TaskStatus];
  if (!color) return status;

  switch (color) {
    case "gray": return chalk.gray(status);
    case "blue": return chalk.blue(status);
    case "yellow": return chalk.yellow(status);
    case "magenta": return chalk.magenta(status);
    case "green": return chalk.green(status);
    default: return status;
  }
}

function colorPriority(priority: string): string {
  const color = PRIORITY_COLORS[priority as Priority];
  if (!color) return priority;

  switch (color) {
    case "red": return chalk.red(priority);
    case "yellow": return chalk.yellow(priority);
    case "blue": return chalk.blue(priority);
    case "gray": return chalk.gray(priority);
    default: return priority;
  }
}

export async function statusCommand(): Promise<void> {
  console.log(chalk.bold("\n📋 notion-autopilot status\n"));

  const databaseId = process.env.NOTION_DATABASE_ID;
  if (!databaseId) {
    console.error(
      chalk.red("  NOTION_DATABASE_ID is not set. Run `notion-autopilot init` first.\n")
    );
    process.exit(1);
  }

  try {
    const tasks = await getAllTasks(databaseId);

    if (tasks.length === 0) {
      console.log(chalk.dim("  No tasks found in the backlog.\n"));
      return;
    }

    const table = new Table({
      head: [
        chalk.bold("Priority"),
        chalk.bold("Task"),
        chalk.bold("Status"),
        chalk.bold("Assignee"),
        chalk.bold("PR Link"),
      ],
      colWidths: [10, 35, 15, 12, 50],
      wordWrap: true,
    });

    for (const task of tasks) {
      table.push([
        colorPriority(task.priority),
        task.name,
        colorStatus(task.status),
        task.assignee || "-",
        task.prLink ? chalk.cyan(task.prLink) : chalk.dim("-"),
      ]);
    }

    console.log(table.toString());

    const ready = tasks.filter((t) => t.status === "Ready" && t.assignee === "AI Agent").length;
    const inProgress = tasks.filter((t) => t.status === "In Progress").length;
    const inReview = tasks.filter((t) => t.status === "In Review").length;

    console.log(
      chalk.dim(
        `\n  ${tasks.length} total | ${ready} ready for AI | ${inProgress} in progress | ${inReview} in review\n`
      )
    );
  } catch (error) {
    if (error instanceof Error) {
      console.error(chalk.red(`\n  Error: ${error.message}\n`));
    }
    process.exit(1);
  }
}
