import "server-only";
import type { AnyDB } from "../data";

/**
 * Is the "AI & ML" section switched on for this committee?
 * Stored in committee_settings.ai_enabled (Settings → AI features).
 * If the SQL upgrade has not been run yet, the column is missing and we treat it as ON.
 */
export async function getAiEnabled(db: AnyDB, committeeId: string): Promise<boolean> {
  const { data, error } = await db.from("committee_settings").select("*").eq("committee_id", committeeId).maybeSingle();
  if (error || !data) return true;
  const v = (data as Record<string, unknown>).ai_enabled;
  return v === undefined || v === null ? true : Boolean(v);
}

export function geminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}
