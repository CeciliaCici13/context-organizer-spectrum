import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CATEGORIES } from "./types";
import type { Category, Entry } from "./types";

export function createStorage(): SupabaseClient {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY!
  );
}

export async function readAllThemes(db: SupabaseClient): Promise<Record<Category, string[]>> {
  const { data, error } = await db.from("themes").select("category, name");
  if (error) throw error;
  const result = Object.fromEntries(CATEGORIES.map((c) => [c, [] as string[]])) as Record<Category, string[]>;
  for (const row of data ?? []) {
    result[row.category as Category]?.push(row.name);
  }
  return result;
}

export async function addTheme(db: SupabaseClient, category: Category, theme: string): Promise<void> {
  const { error } = await db.from("themes").upsert({ category, name: theme });
  if (error) throw error;
}

export async function saveEntry(db: SupabaseClient, entry: Entry): Promise<void> {
  const { error } = await db.from("entries").insert(entry);
  if (error) throw error;
}

export async function listRecentEntries(
  db: SupabaseClient,
  options: { limit?: number; category?: Category; since?: Date } = {}
): Promise<Entry[]> {
  let query = db.from("entries").select("*").order("created_at", { ascending: false });
  if (options.category) query = query.eq("category", options.category);
  if (options.since) query = query.gte("created_at", options.since.toISOString());
  if (options.limit) query = query.limit(options.limit);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Entry[];
}

export async function deleteEntry(db: SupabaseClient, id: string): Promise<void> {
  const { error } = await db.from("entries").delete().eq("id", id);
  if (error) throw error;
}

export async function updateEntryStatus(db: SupabaseClient, id: string, status: Entry["status"]): Promise<void> {
  const { error } = await db.from("entries").update({ status }).eq("id", id);
  if (error) throw error;
}

export async function updateEntryCategory(db: SupabaseClient, id: string, category: Category): Promise<void> {
  const { error } = await db.from("entries").update({ category, user_corrected: true }).eq("id", id);
  if (error) throw error;
}
