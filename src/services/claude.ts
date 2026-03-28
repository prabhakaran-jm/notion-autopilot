import Anthropic from "@anthropic-ai/sdk";
import { GeneratedCode } from "../types.js";

let client: Anthropic;

function getClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set in environment");
    client = new Anthropic({ apiKey });
  }
  return client;
}

export async function generateCode(
  taskName: string,
  taskDescription: string,
  targetPath: string
): Promise<GeneratedCode> {
  const anthropic = getClient();

  const prompt = `You are a senior software engineer. Generate production-quality code for the following task.

## Task: ${taskName}

## Specification:
${taskDescription}

## Target file path: ${targetPath}

## Instructions:
1. Generate clean, well-structured TypeScript code
2. Include necessary imports
3. Add JSDoc comments for public functions
4. Handle edge cases appropriately
5. Follow modern TypeScript best practices

## Response Format:
Respond with a JSON object (no markdown fences) with this exact structure:
{
  "files": [
    {
      "path": "${targetPath}",
      "content": "// the full file content here"
    }
  ],
  "summary": "A 2-3 sentence summary of what was built and key design decisions",
  "prTitle": "A concise PR title (under 72 chars)",
  "prDescription": "A markdown PR description with ## What, ## Why, ## How sections"
}

Return ONLY the JSON object, no other text.`;

  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    messages: [{ role: "user", content: prompt }],
  });

  const responseText =
    message.content[0].type === "text" ? message.content[0].text : "";

  try {
    const parsed = JSON.parse(responseText) as GeneratedCode;
    return parsed;
  } catch {
    // If JSON parsing fails, try to extract JSON from the response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]) as GeneratedCode;
    }
    throw new Error("Failed to parse Claude's response as JSON");
  }
}
