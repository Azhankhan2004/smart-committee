import "server-only";
import { getMembers, getPayments, getSchedules, getSettings, type AnyDB } from "../data";
import { todayInTimeZone } from "../dates";
import { clusterMembers, predictMemberRisks } from "../ml/risk";
import { adminBotFacts } from "./bot-facts";
import { buildFacts } from "./context";

/** Loads everything the AI & ML features need, in one place. */
export async function loadAiData(db: AnyDB, committeeId: string) {
  const settings = await getSettings(db, committeeId);
  if (!settings) return null;
  const [schedules, members, payments] = await Promise.all([
    getSchedules(db, committeeId),
    getMembers(db, committeeId),
    getPayments(db, committeeId),
  ]);
  const today = todayInTimeZone(settings.timezone);
  const risks = predictMemberRisks(members, payments, today);
  const clusters = clusterMembers(risks);
  const facts = buildFacts({ settings, schedules, members, payments, risks, today });
  const botFacts = adminBotFacts({ settings, schedules, members, risks, facts, today });
  return { settings, schedules, members, payments, today, risks, clusters, facts, botFacts };
}
