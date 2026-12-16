import { describe, expect, it } from "vitest";
import { answerQuestion, findSlot, type BotFacts, type BotMonth } from "../src/lib/ai/faq-bot";

const m = (n: number, label: string, phase: BotMonth["phase"], status: BotMonth["status"], winner: string | null, announcedAt: string | null = null): BotMonth => ({
  n, label, dueDate: `2026-${String(10 + n).padStart(2, "0")}-10`.replace("2026-13", "2027-01").replace("2026-14", "2027-02"), phase, status, winner, announcedAt, paidCount: 17, memberCount: 17,
});

const slots = "ABCDEFGHIJKLMNOPQ".split("");
const base: Omit<BotFacts, "audience" | "months" | "private"> = {
  committeeName: "Hope for the Help", currency: "PKR", monthly: 10000, payout: 170000, today: "2026-12-17", lucky: true, dueDay: 10, drawDay: 15, slots,
};

const publicFacts: BotFacts = {
  ...base,
  audience: "public",
  months: [
    m(1, "November 2026", "past", "won", "E", "2026-11-15T10:00:00Z"),
    m(2, "December 2026", "current", "won", "J", "2026-12-15T10:00:00Z"),
    m(3, "January 2027", "upcoming", "hidden", null),
    m(4, "February 2027", "upcoming", "draw", null),
  ],
};

const adminFacts: BotFacts = {
  ...base,
  audience: "admin",
  months: [
    m(1, "November 2026", "past", "won", "E", "2026-11-15T10:00:00Z"),
    m(2, "December 2026", "current", "won", "J", "2026-12-15T10:00:00Z"),
    m(3, "January 2027", "upcoming", "hidden", "Q"),
    m(4, "February 2027", "upcoming", "draw", null),
  ],
  private: {
    paidSlots: slots.filter((s) => s !== "D"), partialSlots: [], unpaidSlots: [], overdueSlots: ["D"],
    currentCollected: 160000, currentExpected: 170000, totalCollected: 330000,
    perSlot: Object.fromEntries(slots.map((s) => [s, { contributed: 20000, status: s === "D" ? "overdue" : "paid" }])),
    risks: [{ slot: "D", level: "high", percent: 71, reasons: ["Often paid after the due date"] }],
  },
};

describe("public assistant", () => {
  it("never reveals an early-drawn future winner", () => {
    const a = answerQuestion("Agli BC kis ki hai?", publicFacts);
    expect(a).toContain("January 2027");
    expect(a).toContain("reveal");
    expect(a).not.toContain("Slot Q");
  });
  it("answers when the BC is given", () => {
    const a = answerQuestion("BC kab milti hai?", publicFacts);
    expect(a).toContain("15 tareekh");
    expect(a).toContain("PKR 170,000");
  });
  it("answers the payment due date", () => {
    expect(answerQuestion("Payment ki last date kya hai?", publicFacts)).toContain("10 tareekh");
  });
  it("does not say who paid", () => {
    const a = answerQuestion("Is mahine kis ne pay nahi kiya?", publicFacts);
    expect(a).toContain("17 / 17");
    expect(a).toContain("private");
  });
  it("keeps risk predictions admin-only", () => {
    expect(answerQuestion("Kaun late kar sakta hai?", publicFacts)).toContain("sirf committee admin");
  });
  it("lists winners and answers about one slot", () => {
    expect(answerQuestion("Kaun kaun jeet chuka hai?", publicFacts)).toContain("Slot J");
    expect(answerQuestion("Slot E ka number kab aayega?", publicFacts)).toContain("Month 1");
    expect(answerQuestion("Slot B ka number kab aayega?", publicFacts)).toContain("lucky draw");
  });
  it("answers about a named month and the end of the committee", () => {
    expect(answerQuestion("December ka winner kaun tha?", publicFacts)).toContain("Slot J");
    expect(answerQuestion("Committee kab khatam hogi?", publicFacts)).toContain("February 2027");
  });
  it("falls back to suggestions", () => {
    expect(answerQuestion("aaj mausam kaisa hai", publicFacts)).toContain("samajh nahi");
  });
});

describe("admin assistant", () => {
  it("shows who has not paid and the money collected", () => {
    expect(answerQuestion("Is mahine kis kis ne pay nahi kiya?", adminFacts)).toContain("Overdue: Slot D");
    expect(answerQuestion("Kitna paisa jama hua hai?", adminFacts)).toContain("PKR 160,000");
  });
  it("gives a slot's full status incl. ML risk", () => {
    const a = answerQuestion("Slot D ka status batao", adminFacts);
    expect(a).toContain("Overdue");
    expect(a).toContain("71%");
  });
  it("admin can see the early-drawn winner", () => {
    expect(answerQuestion("Agli BC kis ki hai?", adminFacts)).toContain("Slot Q");
  });
});

describe("entity extraction", () => {
  it("finds slot letters", () => {
    expect(findSlot(" slot e ka number ", slots)).toBe("E");
    expect(findSlot(" e ka number kab ", slots)).toBe("E");
    expect(findSlot(" is mahine kis ne ", slots)).toBeNull();
  });
});

describe("payout question", () => {
  it("answers how much the winner gets", () => {
    expect(answerQuestion("kitne paise milenge", publicFacts)).toContain("PKR 170,000");
  });
});
