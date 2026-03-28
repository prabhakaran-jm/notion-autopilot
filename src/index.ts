#!/usr/bin/env node

import { Command } from "commander";
import dotenv from "dotenv";
import { initCommand } from "./commands/init.js";
import { runCommand } from "./commands/run.js";
import { statusCommand } from "./commands/status.js";

dotenv.config();

const program = new Command();

program
  .name("notion-autopilot")
  .description(
    "AI-powered backlog-to-PR pipeline. Reads tasks from Notion, generates code with Claude, and ships PRs to GitHub."
  )
  .version("1.0.0");

program
  .command("init")
  .description("Create a Feature Backlog database in Notion with sample tasks")
  .action(initCommand);

program
  .command("run")
  .description("Pick the next ready task and run the full pipeline: Notion → Claude → GitHub PR")
  .option("-t, --task-id <id>", "Run a specific task by its Notion page ID")
  .action(runCommand);

program
  .command("status")
  .description("Show the current status of all tasks in the backlog")
  .action(statusCommand);

program.parse();
