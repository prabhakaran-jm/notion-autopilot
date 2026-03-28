# notion-autopilot

**AI-powered CLI that reads your Notion backlog, generates code with Claude, and ships GitHub PRs autonomously.**

Built for the [Notion AI Challenge](https://mlh.link/notion) by MLH.

---

## How It Works

```
Notion Backlog  →  Claude AI  →  GitHub PR  →  Notion Updated
(read task)      (generate code)  (branch + PR)  (status + link)
```

**notion-autopilot** closes the loop between planning and shipping:

1. **Reads** the highest-priority task from your Notion backlog database
2. **Generates** production-quality code using Claude AI based on the task spec
3. **Creates** a new branch and commits the code to your GitHub repo
4. **Opens** a pull request with an AI-generated description
5. **Updates** the Notion task with the PR link and changes status to "In Review"
6. **Comments** on the Notion page with a build summary

One command. Backlog to PR.

## Notion MCP Tools Demonstrated

This project exercises the full breadth of Notion's API capabilities (mirroring MCP tools):

| Notion MCP Tool | How We Use It |
|---|---|
| `notion-create-database` | `init` creates the backlog DB with schema |
| `notion-search` | Find workspace pages for DB placement |
| `notion-fetch` | Read task details and specifications |
| `notion-query-data-source` | Query for ready tasks sorted by priority |
| `notion-update-page` | Update status, assignee, PR link |
| `notion-create-comment` | Add AI build summary as page comment |
| `notion-create-pages` | Seed sample tasks during init |

## Quick Start

### Prerequisites

- Node.js 18+
- A [Notion internal integration](https://www.notion.so/profile/integrations) with read/write access
- A [GitHub personal access token](https://github.com/settings/tokens) with `repo` scope
- An [Anthropic API key](https://console.anthropic.com/)

### Setup

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/notion-autopilot.git
cd notion-autopilot

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your tokens
```

### Usage

#### 1. Initialize the Backlog

Creates a "Feature Backlog" database in Notion with the proper schema and 3 sample tasks:

```bash
npm run dev -- init
```

Copy the Database ID from the output and add it to your `.env` file.

#### 2. Configure Tasks

In your Notion backlog:
- Set **Target Repo** to your GitHub repo (e.g., `owner/repo`)
- Set **Status** to "Ready" and **Assignee** to "AI Agent" for tasks you want automated

#### 3. Run the Pipeline

```bash
npm run dev -- run
```

Or target a specific task:

```bash
npm run dev -- run --task-id <notion-page-id>
```

#### 4. Check Status

```bash
npm run dev -- status
```

Displays a formatted table of all tasks with their status, priority, and PR links.

## Architecture

```
┌─────────────────┐
│  Notion Backlog  │
│  (Feature DB)    │
└────────┬────────┘
         │ 1. Query ready tasks
         ▼
┌─────────────────┐
│ notion-autopilot │
│     CLI          │
└──┬─────┬────┬───┘
   │     │    │
   │     │    │ 2. Generate code
   │     │    ▼
   │     │  ┌──────────────┐
   │     │  │  Claude API   │
   │     │  │ (Anthropic)   │
   │     │  └──────────────┘
   │     │
   │     │ 3. Branch + Commit + PR
   │     ▼
   │   ┌──────────────┐
   │   │  GitHub API   │
   │   │  (Octokit)    │
   │   └──────────────┘
   │
   │ 4. Update status + comment
   ▼
┌─────────────────┐
│  Notion Backlog  │
│  (Updated)       │
└─────────────────┘
```

## Tech Stack

- **TypeScript + Node.js** — Type-safe, modern runtime
- **@notionhq/client** — Official Notion SDK for database/page operations
- **@anthropic-ai/sdk** — Claude API for AI code generation
- **@octokit/rest** — GitHub API for branch/commit/PR automation
- **commander** — CLI framework
- **chalk + ora + cli-table3** — Beautiful terminal output

## Database Schema

The `init` command creates a database with these properties:

| Property | Type | Description |
|---|---|---|
| Name | Title | Task name |
| Status | Select | Backlog / Ready / In Progress / In Review / Done |
| Priority | Select | P0 / P1 / P2 / P3 |
| Description | Rich Text | Feature spec and requirements |
| PR Link | URL | GitHub pull request URL |
| Assignee | Select | Human / AI Agent |
| Target Repo | Rich Text | GitHub repo (owner/repo) |
| Target Path | Rich Text | File path for generated code |

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `NOTION_TOKEN` | Yes | Notion internal integration token |
| `GITHUB_TOKEN` | Yes | GitHub PAT with repo scope |
| `ANTHROPIC_API_KEY` | Yes | Anthropic API key for Claude |
| `NOTION_DATABASE_ID` | After init | Database ID from `init` command |
| `NOTION_PARENT_PAGE_ID` | Optional | Specific page to create DB under |

## License

MIT
