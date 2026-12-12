import { mutation } from "./_generated/server";
import { v } from "convex/values";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Store a renewal reminder. Email sending is not wired up yet; this
// only records the renewal date so reminders can launch on top of it.
export const createReminder = mutation({
  args: {
    email: v.string(),
    toolName: v.string(),
    trialStartDate: v.string(),
    renewalDate: v.string(),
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
      createdAt: Date.now(),
    });
    return { reminderId };
  },
});
