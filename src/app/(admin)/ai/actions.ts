"use server";
import { revalidatePath } from "next/cache";
import { adminForAction } from "@/lib/auth";
import { friendlyError } from "@/lib/format";
import type { ActionResult } from "@/lib/types";

/** Owner only: show or hide the whole "AI & ML" section for this committee. */
export async function setAiEnabled(enabled: boolean): Promise<ActionResult> {
  try {
    const { db, committeeId, role } = await adminForAction();
    if (role !== "owner") return { ok: false, error: "Only an owner can change this." };
    const { error } = await db.from("committee_settings").update({ ai_enabled: enabled }).eq("committee_id", committeeId);
    if (error) {
      if (error.message.includes("ai_enabled")) {
        return { ok: false, error: "Run the SQL upgrade first: supabase/migrations/20261217000007_ai_features.sql (see docs/AI_SETUP.md)." };
      }
      return { ok: false, error: friendlyError(error) };
    }
    revalidatePath("/", "layout");
    return { ok: true, message: enabled ? "AI features are now visible." : "AI features are now hidden." };
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }
}
