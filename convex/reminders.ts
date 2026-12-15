import { internalMutation, internalQuery, mutation } from "./_generated/server";
import { v } from "convex/values";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Store a renewal reminder. The daily cron in convex/crons.ts
// emails the user the day before renewalDate (see convex/email.ts).
export const createReminder = mutation({
  args: {
    email: v.string(),
    toolName: v.string(),
    trialStartDate: v.string(),
    renewalDate: v.string(),
    signupUrl: v.optional(v.string()),
  },
  returns: v.object({ reminderId: v.id("reminders") }),
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      throw new Error("Please enter a valid email address.");
    }
    if (!DATE_RE.test(args.trialStartDate) || !DATE_RE.test(args.renewalDate)) {
      throw new Error("Dates must be YYYY-MM-DD.");
    }
    if (args.renewalDate < args.trialStartDate) {
      throw new Error("Renewal date cannot be before the trial start date.");
    }
    const reminderId = await ctx.db.insert("reminders", {
      email,
      toolName: args.toolName,
      trialStartDate: args.trialStartDate,
      renewalDate: args.renewalDate,
      signupUrl: args.signupUrl,
      createdAt: Date.now(),
    });
    return { reminderId };
  },
});

// Reminders due for an email: renewal is today or tomorrow (so the
// email lands the day before renewal, with a same-day catch-up if a
// cron run was missed) and not yet sent.
export const dueReminders = internalQuery({
  args: { today: v.string(), tomorrow: v.string() },
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("reminders")
      .withIndex("by_renewalDate", (q) =>
        q.gte("renewalDate", args.today).lte("renewalDate", args.tomorrow)
      )
      .collect();
    return rows.filter((r) => r.sentAt === undefined);
  },
});

export const markSent = internalMutation({
  args: { reminderId: v.id("reminders") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.reminderId, { sentAt: Date.now() });
  },
});
