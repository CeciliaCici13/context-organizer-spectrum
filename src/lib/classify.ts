import Anthropic from "@anthropic-ai/sdk";
import { CATEGORIES } from "./types";
import type { Category, ClassificationResult } from "./types";

const SYSTEM_PROMPT = `You are an information classifier for a personal note-taking app.

Categories (pick exactly one):
- inspiration: personal insights, ideas, epiphanies, sudden thoughts
- to-do: concrete tasks or actions to complete
- trouble-spot: questions, confusion, curiosity without time to explore right now
- to-read: content to read, watch, or listen to later (articles, videos, podcasts)

For each input:
1. Pick the single best category.
2. Pick the best matching existing theme within that category. STRONGLY prefer reusing an existing theme — the bar for proposing a new one is HIGH.
3. If truly no existing theme fits, set needs_new_theme: true and suggest a short (2-4 word) theme name.

Return ONLY a JSON object with no markdown, no explanation:
{
  "category": "inspiration" | "to-do" | "trouble-spot" | "to-read",
  "theme": "<chosen or proposed theme name>",
  "confidence": <float 0-1>,
  "needs_new_theme": <boolean>,
  "suggested_new_theme_name": "<short name, only include when needs_new_theme is true>"
}`;

export function parseClassificationResult(text: string): ClassificationResult {
  const cleaned = text
    .replace(/^```json\s*/im, "")
    .replace(/^```\s*/im, "")
    .replace(/```\s*$/m, "")
    .trim();
  const parsed = JSON.parse(cleaned) as Record<string, unknown>;

  if (!CATEGORIES.includes(parsed.category as Category)) {
    throw new Error(`Invalid category: ${String(parsed.category)}`);
  }
  if (typeof parsed.theme !== "string" || !parsed.theme.trim()) {
    throw new Error("Invalid theme: must be a non-empty string");
  }
  if (typeof parsed.confidence !== "number") {
    throw new Error("Invalid confidence: must be a number");
  }
  if (typeof parsed.needs_new_theme !== "boolean") {
    throw new Error("Invalid needs_new_theme: must be a boolean");
  }

  return {
    category: parsed.category as Category,
    theme: parsed.theme.trim(),
    confidence: Math.min(1, Math.max(0, parsed.confidence)),
    needs_new_theme: parsed.needs_new_theme,
    suggested_new_theme_name:
      typeof parsed.suggested_new_theme_name === "string"
        ? parsed.suggested_new_theme_name.trim() || undefined
        : undefined,
  };
}

export async function classify(
  input: string,
  apiKey: string,
  allThemes: Record<Category, string[]>
): Promise<ClassificationResult> {
  const client = new Anthropic({ apiKey });

  const themesText = CATEGORIES.map((cat) => {
    const themes = allThemes[cat];
    return `${cat}:\n${themes.length > 0 ? themes.map((t) => `  - ${t}`).join("\n") : "  (none yet)"}`;
  }).join("\n");

  const userMessage = `Existing themes by category:\n${themesText}\n\nNew entry to classify:\n"""\n${input}\n"""`;

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 256,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: userMessage }],
  });

  const responseText = message.content[0].type === "text" ? message.content[0].text : "";
  return parseClassificationResult(responseText);
}
