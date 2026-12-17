import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Daily at 01:00 UTC = 09:00 Macau: email users whose trial renews
// tomorrow (i.e. cancel-by is today), via Resend. No-ops with a log
// line until RESEND_API_KEY is set in the deployment env.
crons.daily(
  "send trial renewal reminders",
  { hourUTC: 1, minuteUTC: 0 },
  internal.email.sendDueReminders
);

crons.daily(
  "cleanup search data",
  { hourUTC: 2, minuteUTC: 0 },
  internal.search.cleanupSearchData
);

export default crons;
