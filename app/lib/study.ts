import { addDays, type Category } from "./recommend";

// ForgeHacks Dec 2026 increment (AI + Education): study presets,
// student-plan-first ranking/filtering, and cancel-by calendar
// export. Frontend-only and additive — the verified library, AI
// search and email reminders are untouched.

// One-tap student deadline presets. A preset fills the deadline,
// the work direction and the category chip, and switches ranking to
// student-plan-first, then runs the search immediately — a student
// racing a deadline should not have to type anything.
export interface StudyPreset {
  id: "exam-week" | "coursework" | "video-assignment";
  category: Category;
  // Typical runway for this kind of deadline, in days from today.
  daysFromToday: number;
  directionEn: string;
  directionZh: string;
}

export const STUDY_PRESETS: StudyPreset[] = [
  {
    id: "exam-week",
    category: "learning",
    daysFromToday: 7,
    // Wording carries the concrete exam-revision task (flashcards /
    // memorization / practice tests), not a generic "study" — a
    // generic direction lets AI keywords drift to note-taking apps
    // and a web pick (Notion) outranks real exam tools (Quizlet).
    directionEn:
      "revise for my exam with flashcards, memorization and practice tests",
    directionZh: "考试周复习备考，用闪卡背诵刷题做模拟测试",
  },
  {
    id: "coursework",
    category: "writing",
    daysFromToday: 14,
    directionEn: "write my coursework essay",
    directionZh: "写课程作业论文",
  },
  {
    id: "video-assignment",
    category: "video-editing",
    daysFromToday: 5,
    directionEn: "edit a video assignment for class",
    directionZh: "剪课程视频作业",
  },
];

// --- Cancel-by calendar export ---
//
// Email reminders need an address and a reachable server. A calendar
// event needs neither: the student drops the exact cancel-by date
// (the day before renewal) into the calendar they already check.
// Both builders below are pure string functions so they can be
// unit-checked outside the browser.

export interface CancelEvent {
  toolName: string;
  // YYYY-MM-DD, the day before the trial renews.
  cancelBy: string;
  // YYYY-MM-DD, the day the trial would charge.
  renewalDate: string;
  signupUrl?: string;
}

export function cancelEventFor(
  toolName: string,
  renewalDate: string,
  signupUrl?: string
): CancelEvent {
  return {
    toolName,
    cancelBy: addDays(renewalDate, -1),
    renewalDate,
    signupUrl,
  };
}

function compactDate(dateString: string): string {
  return dateString.replace(/-/g, "");
}

function eventTitle(event: CancelEvent, lang: "en" | "zh"): string {
  return lang === "zh"
    ? `今天取消 ${event.toolName} 试用——明天续费扣款`
    : `Cancel ${event.toolName} trial today — it renews tomorrow`;
}

function eventDetails(event: CancelEvent, lang: "en" | "zh"): string {
  const lines =
    lang === "zh"
      ? [
          `${event.toolName} 试用将于 ${event.renewalDate} 续费扣款。`,
          "如果不想付费，今天就取消。",
        ]
      : [
          `Your ${event.toolName} trial renews and charges on ${event.renewalDate}.`,
          "Cancel today if you do not want to pay.",
        ];
  if (event.signupUrl) lines.push(event.signupUrl);
  lines.push(
    lang === "zh" ? "由 TrialCover 生成" : "Created with TrialCover"
  );
  return lines.join("\n");
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

// Floating local time (no timezone suffix): 09:00–09:30 on the
// cancel-by date, with a reminder one day earlier as well. Floating
// time is deliberate — the event means "9am wherever you are".
export function cancelCalendarIcs(
  event: CancelEvent,
  lang: "en" | "zh",
  now = new Date()
): string {
  const day = compactDate(event.cancelBy);
  const stamp = now
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
  const uid = `trialcover-${event.toolName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}-${day}@trialcover`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TrialCover//Cancel reminder//EN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${day}T090000`,
    `DTEND:${day}T093000`,
    `SUMMARY:${escapeIcsText(eventTitle(event, lang))}`,
    `DESCRIPTION:${escapeIcsText(eventDetails(event, lang))}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(eventTitle(event, lang))}`,
    "TRIGGER:-P1D",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function googleCalendarCancelUrl(
  event: CancelEvent,
  lang: "en" | "zh"
): string {
  const day = compactDate(event.cancelBy);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: eventTitle(event, lang),
    dates: `${day}T090000/${day}T093000`,
    details: eventDetails(event, lang),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

// Browser-side download of the .ics file. Kept here so the card
// component only wires the click.
export function downloadCancelIcs(
  event: CancelEvent,
  lang: "en" | "zh"
): void {
  const blob = new Blob([cancelCalendarIcs(event, lang)], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `trialcover-cancel-${event.toolName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}-${event.cancelBy}.ics`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
