import { internalAction } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import { v } from "convex/values";
import { internal } from "./_generated/api";

// Sends renewal reminder emails via Resend. Runs daily from
// convex/crons.ts. Needs RESEND_API_KEY in the Convex deployment env
// (`npx convex env set RESEND_API_KEY re_...`). Without a key this
// logs and returns instead of failing, so the cron never crashes.
// RESEND_FROM optionally overrides the sender; the default
// onboarding@resend.dev only delivers to the Resend account owner
// until a domain is verified in Resend.

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function cancelByDate(renewalDate: string): string {
  const d = new Date(renewalDate + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - 1);
  return isoDate(d);
}

export const sendDueReminders = internalAction({
  args: {},
  returns: v.object({ sent: v.number(), skipped: v.number() }),
  handler: async (ctx) => {
    const now = new Date();
    const today = isoDate(now);
    const tomorrow = isoDate(new Date(now.getTime() + 24 * 60 * 60 * 1000));
    const due: Doc<"reminders">[] = await ctx.runQuery(internal.reminders.dueReminders, {
      today,
      tomorrow,
    });
    if (due.length === 0) {
      console.log("sendDueReminders: nothing due", { today, tomorrow });
      return { sent: 0, skipped: 0 };
    }
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.log(
        `sendDueReminders: ${due.length} due but RESEND_API_KEY not set; skipping (no-op)`
      );
      return { sent: 0, skipped: due.length };
    }
    const from = process.env.RESEND_FROM ?? "TrialCover <onboarding@resend.dev>";
    let sent = 0;
    for (const r of due) {
      const cancelBy = cancelByDate(r.renewalDate);
      const linkLine = r.signupUrl
        ? `\nManage or cancel here: ${r.signupUrl}`
        : "";
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from,
            to: [r.email],
            subject: `Cancel ${r.toolName} by ${cancelBy} to pay nothing`,
            text:
              `Your ${r.toolName} free trial renews on ${r.renewalDate}.\n` +
              `Cancel by ${cancelBy} to pay nothing.${linkLine}\n\n` +
              `— TrialCover, free trials that cover your deadline\n` +
              `https://merry-shipmas-ochre.vercel.app`,
          }),
        });
        if (!res.ok) {
          console.error(
            `sendDueReminders: Resend ${res.status} for ${r.toolName}`,
            await res.text()
          );
          continue;
        }
        await ctx.runMutation(internal.reminders.markSent, {
          reminderId: r._id,
        });
        sent++;
      } catch (err) {
        console.error(`sendDueReminders: failed for ${r.toolName}`, err);
      }
    }
    console.log(`sendDueReminders: sent ${sent}/${due.length}`);
    return { sent, skipped: due.length - sent };
  },
});
