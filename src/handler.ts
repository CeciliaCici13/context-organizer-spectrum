import { createStorage, readAllThemes, addTheme, saveEntry, listRecentEntries, deleteEntry, updateEntryStatus, updateEntryCategory } from "./lib/storage";
import { classify } from "./lib/classify";
import { CATEGORY_ICONS, CATEGORY_LABELS } from "./lib/types";
import type { Category, Entry } from "./lib/types";

const db = createStorage();
const API_KEY = process.env.ANTHROPIC_API_KEY!;

type Intent = "capture" | "query" | "edit";

function detectIntent(text: string): Intent {
  const lower = text.toLowerCase().trim();
  if (/^(show|list|what|find|get|display)/.test(lower)) return "query";
  if (/(delete|remove|change|mark|update|edit|resolve)/.test(lower)) return "edit";
  return "capture";
}

function parseCategory(text: string): Category | null {
  const lower = text.toLowerCase();
  if (lower.includes("inspiration")) return "inspiration";
  if (lower.includes("to-do") || lower.includes("todo") || lower.includes("task")) return "to-do";
  if (lower.includes("trouble") || lower.includes("question")) return "trouble-spot";
  if (lower.includes("to-read") || lower.includes("read")) return "to-read";
  return null;
}

function parseTimeFilter(text: string): Date | null {
  const lower = text.toLowerCase();
  const now = new Date();
  if (lower.includes("today")) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  if (lower.includes("yesterday")) {
    const d = new Date(now);
    d.setDate(d.getDate() - 1);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  if (lower.includes("this week") || lower.includes("week")) {
    const d = new Date(now);
    d.setDate(d.getDate() - 7);
    return d;
  }
  return null;
}

async function handleCapture(text: string): Promise<string> {
  const allThemes = await readAllThemes(db);
  const result = await classify(text, API_KEY, allThemes);

  if (result.needs_new_theme && result.suggested_new_theme_name) {
    await addTheme(db, result.category, result.suggested_new_theme_name);
  }

  const entry: Entry = {
    id: crypto.randomUUID(),
    category: result.category,
    theme: result.theme,
    content: text,
    created_at: new Date().toISOString(),
    ai_confidence: result.confidence,
    user_corrected: false,
    status: "open",
  };

  await saveEntry(db, entry);

  const icon = CATEGORY_ICONS[result.category];
  const label = CATEGORY_LABELS[result.category];
  const pct = Math.round(result.confidence * 100);
  return `${icon} ${label} · ${result.theme}\nConfidence: ${pct}%\nSaved.`;
}

async function handleQuery(text: string): Promise<string> {
  const category = parseCategory(text);
  const since = parseTimeFilter(text);

  const entries = await listRecentEntries(db, {
    limit: 10,
    category: category ?? undefined,
    since: since ?? undefined,
  });

  if (entries.length === 0) return "No entries found.";

  const lines = entries.map((e, i) => {
    const icon = CATEGORY_ICONS[e.category];
    const preview = e.content.length > 60 ? e.content.slice(0, 57) + "..." : e.content;
    return `${i + 1}. ${icon} ${preview} · ${e.theme}`;
  });

  return lines.join("\n");
}

async function handleEdit(text: string): Promise<string> {
  const lower = text.toLowerCase();
  const [latest] = await listRecentEntries(db, { limit: 1 });

  if (!latest) return "No entries to edit.";

  if (/delete|remove/.test(lower)) {
    await deleteEntry(db, latest.id);
    return "Deleted.";
  }

  if (/resolve|done|complete/.test(lower)) {
    await updateEntryStatus(db, latest.id, "resolved");
    return "Marked as resolved.";
  }

  const newCategory = parseCategory(text);
  if (/change|update/.test(lower) && newCategory) {
    await updateEntryCategory(db, latest.id, newCategory);
    const icon = CATEGORY_ICONS[newCategory];
    const label = CATEGORY_LABELS[newCategory];
    return `Updated to ${icon} ${label}.`;
  }

  return `Not sure what to change. Try:\n• "delete the last one"\n• "mark as done"\n• "change to inspiration"`;
}

export async function handle(text: string): Promise<string> {
  try {
    const intent = detectIntent(text);
    if (intent === "query") return await handleQuery(text);
    if (intent === "edit") return await handleEdit(text);
    return await handleCapture(text);
  } catch (err) {
    console.error(err);
    return "Something went wrong. Please try again.";
  }
}
