import ora from "ora";
import chalk from "chalk";
import { createBacklogDatabase, seedSampleTasks, searchPages } from "../services/notion.js";

export async function initCommand(): Promise<void> {
  console.log(chalk.bold("\n🚀 notion-autopilot init\n"));
  console.log("This will create a Feature Backlog database in your Notion workspace.\n");

  const spinner = ora("Searching for pages in your workspace...").start();

  try {
    // Search for a workspace page to use as parent
    const pages = await searchPages("");

    if (pages.length === 0) {
      spinner.fail("No pages found in your workspace. Create a page in Notion first.");
      console.log(
        chalk.dim(
          "\nMake sure your integration has access to at least one page.\n" +
            "Go to a Notion page → ··· menu → Connections → Add your integration."
        )
      );
      process.exit(1);
    }

    // Use the first page as parent, or use NOTION_PARENT_PAGE_ID if set
    const parentPageId = process.env.NOTION_PARENT_PAGE_ID || pages[0].id;
    const parentTitle = pages.find((p) => p.id === parentPageId)?.title || "workspace page";

    spinner.text = `Creating backlog database under "${parentTitle}"...`;

    const databaseId = await createBacklogDatabase(parentPageId);

    spinner.text = "Seeding sample tasks...";
    await seedSampleTasks(databaseId);

    spinner.succeed("Feature Backlog created successfully!\n");

    console.log(chalk.green("  Database ID: ") + chalk.bold(databaseId));
    console.log(
      chalk.dim("\n  Add this to your .env file:")
    );
    console.log(chalk.cyan(`  NOTION_DATABASE_ID=${databaseId}\n`));

    console.log(chalk.dim("  3 sample tasks have been created:"));
    console.log(chalk.dim("  • Add health check endpoint (P0, Ready, AI Agent)"));
    console.log(chalk.dim("  • Create utility for date formatting (P1, Ready, AI Agent)"));
    console.log(chalk.dim("  • Implement rate limiter middleware (P2, Backlog, Human)\n"));

    console.log(
      chalk.yellow("  Next steps:\n") +
        chalk.dim("  1. Set NOTION_DATABASE_ID in your .env file\n") +
        chalk.dim("  2. Update 'Target Repo' in Notion for each task (e.g., owner/repo)\n") +
        chalk.dim("  3. Run: notion-autopilot run\n")
    );
  } catch (error) {
    spinner.fail("Failed to initialize database");
    if (error instanceof Error) {
      console.error(chalk.red(`\n  Error: ${error.message}\n`));
      if (error.message.includes("Could not find")) {
        console.log(
          chalk.dim(
            "  Make sure your Notion integration has access to a page.\n" +
              "  Go to a page → ··· menu → Connections → Add your integration.\n"
          )
        );
      }
    }
    process.exit(1);
  }
}
