export type Category = "inspiration" | "to-do" | "trouble-spot" | "to-read";

export const CATEGORIES: Category[] = ["inspiration", "to-do", "trouble-spot", "to-read"];

export const CATEGORY_LABELS: Record<Category, string> = {
  "inspiration": "Inspiration",
  "to-do": "To-do",
  "trouble-spot": "Trouble Spot",
  "to-read": "To-read",
};

export const CATEGORY_ICONS: Record<Category, string> = {
  "inspiration": "💡",
  "to-do": "✅",
  "trouble-spot": "❗",
  "to-read": "📖",
};

export interface Entry {
  id: string;
  category: Category;
  theme: string;
  content: string;
  created_at: string;         // ISO 8601
  ai_confidence: number;      // 0–1
  user_corrected: boolean;
  status: "open" | "resolved" | "archived";
}

export interface ClassificationResult {
  category: Category;
  theme: string;
  confidence: number;
  needs_new_theme: boolean;
  suggested_new_theme_name?: string;
}
