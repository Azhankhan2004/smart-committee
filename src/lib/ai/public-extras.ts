import "server-only";
import { createServiceClient, serviceRoleConfigured } from "../supabase/admin";

export type PublicBotExtras = { aiEnabled: boolean; dueDay: number | null; drawDay: number | null };

/**
 * Small, non-private settings the public assistant needs (payment due day, winner announcement day)
 * and whether the owner has AI features switched on. Read on the server with the service role;
 * only these three values ever reach the page.
 */
export async function getPublicBotExtras(slug: string): Promise<PublicBotExtras> {
  const fallback: PublicBotExtras = { aiEnabled: true, dueDay: null, drawDay: null };
  if (!serviceRoleConfigured()) return fallback;
  try {
    const { data } = await createServiceClient()
      .from("committees")
      .select("committee_settings(*)")
      .eq("slug", slug)
      .maybeSingle();
    const raw = (data as { committee_settings?: unknown } | null)?.committee_settings;
    const s = (Array.isArray(raw) ? raw[0] : raw) as Record<string, unknown> | undefined;
    if (!s) return fallback;
    return {
      aiEnabled: s.ai_enabled === undefined || s.ai_enabled === null ? true : Boolean(s.ai_enabled),
      dueDay: typeof s.payment_due_day === "number" ? s.payment_due_day : null,
      drawDay: typeof s.winner_announcement_day === "number" ? s.winner_announcement_day : null,
    };
  } catch {
    return fallback;
  }
}
