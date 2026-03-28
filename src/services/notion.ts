import { Client } from "@notionhq/client";
import type {
  PageObjectResponse,
  RichTextItemResponse,
} from "@notionhq/client/build/src/api-endpoints.js";
import { Task, TaskStatus, TASK_STATUSES, PRIORITIES } from "../types.js";

let client: Client;

export function getNotionClient(): Client {
  if (!client) {
    const token = process.env.NOTION_TOKEN;
    if (!token) throw new Error("NOTION_TOKEN is not set in environment");
    client = new Client({ auth: token });
  }
  return client;
}

function extractPlainText(richText: RichTextItemResponse[]): string {
  return richText.map((t) => t.plain_text).join("");
}

function extractPageProperty(page: PageObjectResponse, name: string): string {
  const prop = page.properties[name];
  if (!prop) return "";

  switch (prop.type) {
    case "title":
      return extractPlainText(prop.title);
    case "rich_text":
      return extractPlainText(prop.rich_text);
    case "select":
      return prop.select?.name ?? "";
    case "url":
      return prop.url ?? "";
    default:
      return "";
  }
}

export function pageToTask(page: PageObjectResponse): Task {
  return {
    id: page.id,
    name: extractPageProperty(page, "Name"),
    status: extractPageProperty(page, "Status") as TaskStatus,
    priority: extractPageProperty(page, "Priority") as Task["priority"],
    description: extractPageProperty(page, "Description"),
    prLink: extractPageProperty(page, "PR Link") || null,
    assignee: extractPageProperty(page, "Assignee"),
    targetRepo: extractPageProperty(page, "Target Repo"),
    targetPath: extractPageProperty(page, "Target Path"),
  };
}

export async function createBacklogDatabase(parentPageId: string): Promise<string> {
  const notion = getNotionClient();

  const statusOptions = TASK_STATUSES.map((name) => ({ name }));
  const priorityOptions = PRIORITIES.map((name) => ({ name }));

  const db = await notion.databases.create({
    parent: { type: "page_id", page_id: parentPageId },
    title: [{ type: "text", text: { content: "Feature Backlog" } }],
    icon: { type: "emoji", emoji: "🚀" },
    properties: {
      Name: { title: {} },
      Status: { select: { options: statusOptions } },
      Priority: { select: { options: priorityOptions } },
      Description: { rich_text: {} },
      "PR Link": { url: {} },
      Assignee: {
        select: {
          options: [{ name: "Human" }, { name: "AI Agent" }],
        },
      },
      "Target Repo": { rich_text: {} },
      "Target Path": { rich_text: {} },
    },
  });

  return db.id;
}

export async function seedSampleTasks(databaseId: string): Promise<void> {
  const notion = getNotionClient();

  const sampleTasks = [
    {
      name: "Add health check endpoint",
      description:
        "Create a /health endpoint that returns { status: 'ok', timestamp: ISO string }. Use Express.js. Include proper HTTP status codes.",
      priority: "P0",
      status: "Ready",
      assignee: "AI Agent",
      targetRepo: "",
      targetPath: "src/health.ts",
    },
    {
      name: "Create utility for date formatting",
      description:
        "Build a utility module with functions: formatRelative(date) returns '2 hours ago' style strings, formatISO(date) returns ISO strings, parseDate(str) parses various date formats. Use no external dependencies.",
      priority: "P1",
      status: "Ready",
      assignee: "AI Agent",
      targetRepo: "",
      targetPath: "src/utils/dates.ts",
    },
    {
      name: "Implement rate limiter middleware",
      description:
        "Create an Express middleware that rate-limits requests per IP. Config: windowMs (default 15min), maxRequests (default 100). Use in-memory store. Return 429 with Retry-After header when limit exceeded.",
      priority: "P2",
      status: "Backlog",
      assignee: "Human",
      targetRepo: "",
      targetPath: "src/middleware/rateLimiter.ts",
    },
  ];

  for (const task of sampleTasks) {
    await notion.pages.create({
      parent: { database_id: databaseId },
      properties: {
        Name: { title: [{ text: { content: task.name } }] },
        Status: { select: { name: task.status } },
        Priority: { select: { name: task.priority } },
        Description: { rich_text: [{ text: { content: task.description } }] },
        Assignee: { select: { name: task.assignee } },
        "Target Repo": { rich_text: [{ text: { content: task.targetRepo } }] },
        "Target Path": { rich_text: [{ text: { content: task.targetPath } }] },
      },
    });
  }
}

export async function queryReadyTasks(databaseId: string): Promise<Task[]> {
  const notion = getNotionClient();

  const response = await notion.databases.query({
    database_id: databaseId,
    filter: {
      and: [
        { property: "Status", select: { equals: "Ready" } },
        { property: "Assignee", select: { equals: "AI Agent" } },
      ],
    },
    sorts: [
      {
        property: "Priority",
        direction: "ascending",
      },
    ],
  });

  return response.results
    .filter((page): page is PageObjectResponse => "properties" in page)
    .map(pageToTask);
}

export async function getAllTasks(databaseId: string): Promise<Task[]> {
  const notion = getNotionClient();

  const response = await notion.databases.query({
    database_id: databaseId,
    sorts: [
      { property: "Priority", direction: "ascending" },
      { property: "Status", direction: "ascending" },
    ],
  });

  return response.results
    .filter((page): page is PageObjectResponse => "properties" in page)
    .map(pageToTask);
}

export async function getTaskById(pageId: string): Promise<Task> {
  const notion = getNotionClient();
  const page = (await notion.pages.retrieve({ page_id: pageId })) as PageObjectResponse;
  return pageToTask(page);
}

export async function updateTaskStatus(
  pageId: string,
  status: TaskStatus,
  prLink?: string
): Promise<void> {
  const notion = getNotionClient();

  if (prLink) {
    await notion.pages.update({
      page_id: pageId,
      properties: {
        Status: { select: { name: status } },
        "PR Link": { url: prLink },
      },
    });
  } else {
    await notion.pages.update({
      page_id: pageId,
      properties: {
        Status: { select: { name: status } },
      },
    });
  }
}

export async function addComment(pageId: string, content: string): Promise<void> {
  const notion = getNotionClient();

  await notion.comments.create({
    parent: { page_id: pageId },
    rich_text: [{ type: "text", text: { content } }],
  });
}

export async function searchPages(query: string): Promise<{ id: string; title: string }[]> {
  const notion = getNotionClient();

  const response = await notion.search({
    query,
    filter: { value: "page", property: "object" },
    page_size: 10,
  });

  return response.results
    .filter((page): page is PageObjectResponse => "properties" in page)
    .map((page) => {
      const titleProp = Object.values(page.properties).find((p) => p.type === "title");
      const title =
        titleProp && titleProp.type === "title"
          ? extractPlainText(titleProp.title)
          : "Untitled";
      return { id: page.id, title };
    });
}
