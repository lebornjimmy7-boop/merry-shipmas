"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Category } from "./recommend";

// Bilingual UI (English / Simplified Chinese).
//
// Prerendered HTML is always English; after hydration the provider
// restores the saved choice from localStorage (`trialcover.lang`),
// or falls back to the browser language (zh* -> Chinese). The header
// toggle switches instantly and persists the choice. Tool data is
// not translated here: cards use the seed library's own Chinese
// fields in Chinese mode and its English display fields in English
// mode, so no tool facts are invented in either language.

export type Lang = "en" | "zh";

const LANG_STORAGE_KEY = "trialcover.lang";

export const CATEGORY_LABELS: Record<Category, Record<Lang, string>> = {
  "video-editing": { en: "Video editing", zh: "视频剪辑" },
  writing: { en: "Writing", zh: "写作" },
  design: { en: "Design", zh: "设计" },
  development: { en: "Development", zh: "开发" },
  learning: { en: "Learning", zh: "学习" },
};

const en = {
  // Header / landing
  findMyTrial: "Find my trial",
  share: "Share",
  heroTitle: "A free trial that actually covers your deadline.",
  heroBody:
    "Tell TrialCover when your work is due and what you are making. It finds free trials and free tiers that last through that date, with card and auto-renewal traps flagged before you sign up. Students: one-tap deadline presets rank student plans first, and every trial gets a cancel-by calendar export.",
  heroCta: "Find trials that cover my deadline",
  heroCaption: "AI searches the live web for your specific need · 37-tool verified library as backup",
  findHeading: "When is it due?",
  findSub: "One deadline, one direction. That is all it takes.",
  tagline: ["Start the trial today.", "Finish before it charges you."],
  whyHeading: "Why TrialCover",
  benefits: [
    {
      title: "Coverage checked against your deadline",
      body: "Every trial is measured against the date you enter. If it runs out early, we show exactly how many days short it falls.",
    },
    {
      title: "Renewal traps flagged up front",
      body: "Card required? Auto-renews? Verified against official pricing pages, and anything unverified is labelled unknown, never hidden.",
    },
    {
      title: "Free tiers count too",
      body: "Plenty of tools need no trial at all. Permanent free tiers are ranked alongside trials, so you never start a clock you do not need.",
    },
  ],
  howHeading: "How it works",
  steps: [
    {
      n: "1",
      title: "Give a deadline and a direction",
      body: "Pick the date your work is due and say what you are making: a video, an essay, a poster, an app, a study plan.",
    },
    {
      n: "2",
      title: "Get a ranked shortlist",
      body: "Tools whose trial covers you through the deadline come first, then no-card and no-auto-renewal options, then lower prices.",
    },
    {
      n: "3",
      title: "Sign up, set the reminder",
      body: "Jump straight to the official signup page, then save your renewal date so the trial never quietly turns into a charge.",
    },
  ],
  faqHeading: "Questions",
  faqs: [
    {
      q: "What is TrialCover?",
      a: "A free-trial finder for deadline work. You enter a deadline and what you are working on; it returns tools whose free trial or free tier covers you through that date, ranked by coverage, card requirements, auto-renewal risk, and price.",
    },
    {
      q: "Where does the tool data come from?",
      a: "A hand-verified library of 37 tools across video editing, writing, design, development, and learning. Trial terms were checked against official pricing pages on Dec 10, 2026. Each card links its source, and terms can change, so confirm on the signup page.",
    },
    {
      q: "What does “unknown” mean on a card?",
      a: "It means the card requirement or auto-renewal behaviour could not be verified from official sources. We show it instead of guessing, so you know to check before you sign up.",
    },
    {
      q: "Does TrialCover sign me up or take my card?",
      a: "No. Signup happens on the tool's own site, through the link on each card. TrialCover never sees your payment details.",
    },
    {
      q: "How do renewal reminders work?",
      a: "Tell us the day you start a trial and your email. We email you the day before it renews, with the exact cancel-by date, so you can cancel in time and pay nothing.",
    },
    {
      q: "What if my kind of work is not listed?",
      a: "Pick the closest category, or describe the work in your own words and the category is detected for you. The library covers common tools first; rarer ones are being added.",
    },
  ],
  finalHeading: "Your deadline is closer than the trial is long.",
  finalCaption:
    "No account needed — card requirements flagged up front. Signup happens on each tool's own site.",
  footer: "TrialCover · Built for Merry Shipmas, Dec 2026",
  backToTop: "Back to top",

  // Direct page navigation (no sequential prev/next flow)
  heroHow: "How it works",
  pagerAria: "Pages",
  pageNames: ["Intro", "How it works", "Why TrialCover", "Find trials", "Questions"],
  pageTabs: ["Intro", "How", "Why", "Find", "FAQ"],
  goToPage: (name: string) => `Go to: ${name}`,

  // Finder form
  deadlineLabel: "Your deadline",
  directionLabel: "What are you working on?",
  directionPlaceholder: "e.g. edit a vlog, write my essay, 剪视频…",
  categoryAria: "Category",
  noCardFilter: "No card required",
  noCardHint:
    "Hiding trials that need a card; free tiers first. Tools with an unknown card requirement stay visible, labelled unknown.",
  pricesIn: "Prices in",
  // Study presets + student-plan toggle (ForgeHacks increment)
  presetsLabel: "Student deadline? One tap:",
  presetNames: {
    "exam-week": "Exam week",
    coursework: "Coursework due",
    "video-assignment": "Video assignment",
  } as Record<string, string>,
  presetHint: (days: number) =>
    `Due in ${days} days · student plans ranked first`,
  studentOnlyFilter: "Student plans only",
  studentFirstFilter: "Student plans first",
  studentOnlyActive: "Student plans only \u2713",
  studentOnlyHint:
    "Showing only tools with a student price or free student plan. Live web results are hidden here — their student plans are unverified.",
  studentFirstHint: "Student plans are ranked first.",
  rankingStudentFirst: "Student-plan tools that cover you are ranked first.",
  noStudentEmpty:
    "No student-plan option covers this deadline. Turn the filter off to see every trial.",
  detectedCategory: (label: string) =>
    `Detected category: ${label} — pick a chip above to override.`,
  findButton: "Find trials that cover my deadline",
  errPickDeadline: "Pick your deadline first.",
  errPastDeadline: "That deadline is in the past. Pick a future date.",
  errPickDirection:
    "Tell us what you are working on, or pick a category above \u2014 otherwise we cannot rank anything for you.",
  emptyCovering:
    "Nothing covers this deadline yet. Try a nearer deadline, a different category, or describe the work in more detail.",
  bundledNote: (date: string) =>
    `Showing the built-in tool library, verified ${date} against official pricing pages.`,

  // Results
  resultsHeading: (count: number, deadline: string, category: string | null) =>
    `${count} option${count === 1 ? "" : "s"} cover your ${deadline} deadline${
      category ? ` for ${category.toLowerCase()}` : ""
    }`,
  neededDays: (days: number) =>
    `You need ${days} day${days === 1 ? "" : "s"} of cover from today.`,
  nextStepTitle: "Next step",
  nextStepBody:
    "Pick a tool below and tap its Sign up button to start the trial — then set a reminder on that card so it never auto-renews on you.",
  topPickTitle: "Top pick for your deadline",
  moreOptionsHeading: "More options that cover you",
  reasonCoversUntil: (date: string) =>
    `Started today, it covers you until ${date} — past your deadline`,
  reasonFreeTier: "Permanent free tier — no trial clock ticking at all",
  reasonNoCard: "No card needed to start",
  reasonNoAutoRenew: "No auto-renewal trap",
  reasonStudentPlan: "Has a student plan",
  reasonPrice: (parts: string) => `Then ${parts} if you keep it`,
  rankingNoCard:
    "No-card filter on: free tiers first, then trials, ranked by no auto-renewal risk, then lower price.",
  rankingDefault:
    "Ranked by coverage first, then no card, no auto-renewal risk, then lower price.",
  termsVerified:
    "Trial terms verified Dec 10, 2026 — always confirm on the signup page.",
  ratesLive: (updated: string | null) =>
    `Prices converted from USD at live rates (open.er-api.com${
      updated ? `, updated ${updated}` : ""
    }); approx only — the tool's own pricing page is final.`,
  ratesApprox:
    "Prices converted from USD at approx rates; approx only — the tool's own pricing page is final.",
  noNoCardEmpty:
    "No no-card option covers this deadline. Turn the filter off to see trials that require a card.",
  tooShortHeading: "Trial too short for this deadline",
  tooShortSub: (deadline: string) =>
    `The trial alone runs out before ${deadline}. Shown so you can see exactly how short each one falls. Some of these also have a free version — check Trial details on each card.`,
  shareWithFriend: "Share TrialCover with a friend",
  shareHint: "Know someone racing a deadline? Send them this.",

  // Tool card
  trialCoversBadge: (days: number, date: string) =>
    `${days}-day trial started today covers you until ${date}`,
  freeTierBadge: "Free tier — no trial clock, no renewal date",
  tooShortBadge: (days: number, end: string, short: number, deadline: string) =>
    `${days}-day trial started today ends ${end} — ${short} day${
      short === 1 ? "" : "s"
    } short of your ${deadline} deadline`,
  cardRequired: "Card required",
  noCardNeeded: "No card needed",
  cardUnknown: "⚠ Card requirement UNVERIFIED — may still need a card",
  unknownUnderNoCard:
    "Shown under the no-card filter only because its card requirement is unverified — unlike confirmed no-card tools, it may ask for a card at signup.",
  autoRenewTrial: (date: string) =>
    `Auto-renews after the trial — cancel before ${date} if you start today`,
  autoRenewPaid: "Paid plan auto-renews if you upgrade",
  autoRenewUnknown: "Auto-renewal unknown — check before signing up",
  trialUnverified: "⚠ Trial UNVERIFIED — confirm on the official page before signing up",
  noAutoRenewal: "No auto-renewal",
  priceUnknown: "Price after trial unknown — check the pricing page.",
  priceLine: (parts: string) =>
    `After the trial: ${parts} — full pricing on the signup page.`,
  pricePaidLine: (parts: string) =>
    `Paid plan from ${parts} — the free tier above costs nothing; full pricing on the signup page.`,
  priceFrom: (usd: string) => `from $${usd}`,
  priceApprox: (converted: string) => `approx ${converted}`,
  studentPlan: "Student plan:",
  detailsSummary: "Trial details and caveats",
  includes: "Includes:",
  watchOut: "Watch out:",
  verifiedSource: (date: string) =>
    `Verified ${date} against the official pricing page.`,
  source: "Source",
  signUpAt: (name: string) => `Sign up at ${name}`,
  remindButton: "Remind me / calendar",

  // Reminder form
  reminderIntro: (name: string) =>
    `We email you the day before your ${name} trial renews — in time to cancel before the renewal date below and pay nothing.`,
  emailLabel: "Email",
  startDateLabel: "Trial start date",
  renewsOn: (days: number, date: string) =>
    `${days}-day trial renews on ${date}. We'll email you the day before.`,
  pickStart: "Pick the day you start the trial.",
  errEmail: "Please enter a valid email address.",
  errStartPast: "Trial start date cannot be before today.",
  reminderPrivacy:
    "Privacy: your email is used only for this one reminder \u2014 no account, no marketing, never sold.",
  webRemindUnknown:
    "Trial length is unverified, so we cannot set a cancel-by reminder yet \u2014 confirm the trial days on the official page first.",
  saveReminder: "Save renewal reminder",
  saving: "Saving…",
  savedConvex: (name: string, date: string) =>
    `Saved. Your ${name} trial renews on ${date} — we'll email you the day before so you can cancel in time.`,
  savedDevice: (name: string, date: string) =>
    `Saved on this device (server unreachable, so no email this time). Your ${name} trial renews on ${date} — set your own calendar alert for the day before.`,
  // Cancel-by calendar export (ForgeHacks increment)
  calendarExportLabel: (cancelBy: string) =>
    `Or put the cancel-by date (${cancelBy}) in your calendar — no email needed:`,
  calendarDownloadIcs: "Download .ics",
  calendarGoogle: "Add to Google Calendar",

  // AI thinking + live web search
  aiSearching: "AI is thinking and searching the live web for trials that fit\u2026",
  aiStepKeywords: "Pulling out your exact keywords",
  aiStepWeb: "Searching the live web for free trials",
  aiStepTerms: "Checking trial terms on official pages",
  aiSearchingHint: "Library picks below are instant — live web results merge in when ready.",
  aiUnderstood: (task: string) => `AI understood: ${task}`,
  aiKeywords: "Keywords",
  aiWebBadge: "Found live on the web",
  aiLibraryBadge: "Verified library",
  aiMatchedTags: (tags: string) => `Matches: ${tags}`,
  aiTermsPageChecked: (date: string) =>
    `Terms checked on the official page \u00b7 ${date}`,
  aiTermsSearchOnly: (date: string) =>
    `From live web search ${date} \u2014 confirm terms on the official page before signing up`,
  aiTrialUnknown: "Trial length unverified \u2014 check the official page",
  aiPriceAfter: (price: string) => `After trial: ${price}`,
  aiSearchFailed:
    "Live AI search did not return this time \u2014 showing the verified library below.",
  aiNoExact:
    "No exact match in the verified library for this specific need \u2014 live web results are ranked first.",

  // Share
  qrShow: "Share QR code",
  qrScan: "Scan to open TrialCover",
  qrDownload: "Download QR (SVG)",
  linkCopied: "Link copied",
  shareTitle: "TrialCover — free trials that cover your deadline",
  shareText:
    "Tell it your deadline, it finds free trials that cover you through that day and flags card/auto-renew traps",
};

export type Strings = typeof en;

const zh: Strings = {
  findMyTrial: "找我的试用",
  share: "分享",
  heroTitle: "一个真正能覆盖你截止日期的免费试用。",
  heroBody:
    "告诉 TrialCover 你的工作哪天到期、你在做什么。它会找出能撑到那天的免费试用和免费版，并在你注册之前标清绑卡和自动续费的坑。学生还有一键死线预设、学生计划优先排序，每个试用都能导出最晚取消日期到日历。",
  heroCta: "找能覆盖我截止日期的试用",
  heroCaption: "AI 按你的具体需求联网搜索 · 37 个已核实工具库兜底",
  findHeading: "什么时候到期？",
  findSub: "一个截止日期，一个方向，就够了。",
  tagline: ["今天 开始 试用。", "在 它 扣费 之前 做完。"],
  whyHeading: "为什么用 TrialCover",
  benefits: [
    {
      title: "按你的截止日期核对覆盖",
      body: "每个试用都按你输入的日期衡量。如果提前到期，我们会确切告诉你差几天。",
    },
    {
      title: "续费陷阱提前标清",
      body: "要绑卡吗？会自动续费吗？已对照官网定价页核实，核实不了的一律标为未知，绝不隐藏。",
    },
    {
      title: "免费版也算数",
      body: "很多工具根本不需要试用。永久免费版会和试用一起排名，你不用开启一个根本不需要的倒计时。",
    },
  ],
  howHeading: "怎么用",
  steps: [
    {
      n: "1",
      title: "给截止日期和方向",
      body: "选好工作到期的日期，说清你在做什么：一个视频、一篇论文、一张海报、一个应用、一份学习计划。",
    },
    {
      n: "2",
      title: "拿到排名后的清单",
      body: "试用能覆盖到截止日期的排在前面，然后是不用绑卡、不会自动续费的选项，再然后是价格更低的。",
    },
    {
      n: "3",
      title: "注册，设好提醒",
      body: "直接跳到官网注册页，然后保存续费日期，试用就不会悄悄变成一笔扣费。",
    },
  ],
  faqHeading: "常见问题",
  faqs: [
    {
      q: "TrialCover 是什么？",
      a: "一个为赶截止日期而做的免费试用查找工具。你输入截止日期和在做的工作，它返回免费试用或免费版能覆盖到那天的工具，并按覆盖情况、绑卡要求、自动续费风险和价格排名。",
    },
    {
      q: "工具数据从哪来？",
      a: "一个人工核实的 37 个工具库，覆盖视频剪辑、写作、设计、开发和学习。试用条款已于 2026 年 12 月 10 日对照官网定价页核对。每张卡都附来源链接，条款可能变化，请在注册页再确认。",
    },
    {
      q: "卡片上的「未知」是什么意思？",
      a: "意思是绑卡要求或自动续费行为无法从官方来源核实。我们把它标出来而不是猜，这样你注册前就知道要自己检查。",
    },
    {
      q: "TrialCover 会帮我注册或拿我的卡吗？",
      a: "不会。注册在工具自己的网站上完成，通过每张卡的链接跳转。TrialCover 永远看不到你的支付信息。",
    },
    {
      q: "续费提醒怎么工作？",
      a: "告诉我们你开始试用的那天和你的邮箱。我们会在续费前一天发邮件，写明最晚取消日期，赶得及取消、一分钱不用付。",
    },
    {
      q: "如果我的工作类型不在列表里？",
      a: "选最接近的分类，或者用自己的话描述工作，我们会为你识别分类。工具库先覆盖常用工具，更冷门的正在加入。",
    },
  ],
  finalHeading: "你的截止日期，比试用期结束得更早。",
  finalCaption: "无需注册账号——绑卡要求提前标清。注册在每个工具自己的网站完成。",
  footer: "TrialCover · 为 Merry Shipmas 而作，2026 年 12 月",
  backToTop: "回到顶部",

  heroHow: "怎么用",
  pagerAria: "页面导航",
  pageNames: ["首页", "怎么用", "为什么用 TrialCover", "找试用", "常见问题"],
  pageTabs: ["首页", "怎么用", "为什么", "查找", "常见问题"],
  goToPage: (name: string) => `跳到：${name}`,

  deadlineLabel: "你的截止日期",
  directionLabel: "你在做什么？",
  directionPlaceholder: "例如：剪 Vlog、写论文、剪视频…",
  categoryAria: "分类",
  noCardFilter: "不用绑卡",
  noCardHint:
    "正在隐藏需要绑卡的试用，免费版排在前面。绑卡要求未知的工具仍会显示，并标为未知。",
  pricesIn: "价格货币",
  presetsLabel: "学生死线？一键开始：",
  presetNames: {
    "exam-week": "考试周",
    coursework: "课程作业",
    "video-assignment": "视频作业",
  } as Record<string, string>,
  presetHint: (days: number) => `${days} 天后到期 · 学生计划优先排序`,
  studentOnlyFilter: "只看学生计划",
  studentFirstFilter: "学生计划优先",
  studentOnlyActive: "只看学生计划 \u2713",
  studentOnlyHint:
    "只显示有学生价或学生免费计划的工具。联网结果在这里隐藏——它们的学生计划未核实。",
  studentFirstHint: "学生计划已优先排序。",
  rankingStudentFirst: "能覆盖且有学生计划的工具排在前面。",
  noStudentEmpty:
    "没有学生计划选项能覆盖这个截止日期。关掉筛选可以看到全部试用。",
  detectedCategory: (label: string) =>
    `已识别分类：${label}——点上方标签可以改。`,
  findButton: "找能覆盖我截止日期的试用",
  errPickDeadline: "先选你的截止日期。",
  errPastDeadline: "这个截止日期已经过去了，请选一个未来的日期。",
  errPickDirection: "先说清你在做什么，或点选上方一个分类——不然没法为你排名。",
  emptyCovering:
    "暂时没有能覆盖这个截止日期的选项。试试更近的截止日期、换个分类，或把工作描述得更具体。",
  bundledNote: (date: string) =>
    `正在显示内置工具库，已于 ${date} 对照官网定价页核实。`,

  resultsHeading: (count: number, deadline: string, category: string | null) =>
    `${count} 个选项能覆盖你 ${deadline} 的截止日期${
      category ? `（${category}）` : ""
    }`,
  neededDays: (days: number) => `从今天起你需要 ${days} 天的覆盖。`,
  nextStepTitle: "下一步",
  nextStepBody:
    "从下面选一个工具，点卡片上的「去注册」按钮开始试用——然后在同一张卡上设个续费提醒，就不会被自动扣费了。",
  topPickTitle: "最推荐",
  moreOptionsHeading: "其他能覆盖的选择",
  reasonCoversUntil: (date: string) =>
    `今天开始能覆盖到 ${date}，撑得过你的截止日期`,
  reasonFreeTier: "永久免费版，根本没有试用倒计时",
  reasonNoCard: "不用绑卡就能开始",
  reasonNoAutoRenew: "没有自动续费的坑",
  reasonStudentPlan: "有学生计划",
  reasonPrice: (parts: string) => `之后想继续用，${parts}`,
  rankingNoCard:
    "不用绑卡筛选已开启：免费版在前、试用在后，按无自动续费风险、再按价格从低到高排名。",
  rankingDefault:
    "先按覆盖情况排名，然后是不用绑卡、无自动续费风险，再然后是价格从低到高。",
  termsVerified: "试用条款已于 2026 年 12 月 10 日核实——请务必在注册页再确认。",
  ratesLive: (updated: string | null) =>
    `价格按实时汇率从美元换算（open.er-api.com${
      updated ? `，更新于 ${updated}` : ""
    }）；仅为近似值——以工具自己的定价页为准。`,
  ratesApprox:
    "价格按近似汇率从美元换算；仅为近似值——以工具自己的定价页为准。",
  noNoCardEmpty:
    "没有不用绑卡的选项能覆盖这个截止日期。关掉筛选可以看到需要绑卡的试用。",
  tooShortHeading: "试用期太短，覆盖不了这个截止日期",
  tooShortSub: (deadline: string) =>
    `单靠试用会在 ${deadline} 之前到期。列在这里让你确切看到每个差几天。其中一些也有免费版——看每张卡的「试用详情」。`,
  shareWithFriend: "把 TrialCover 分享给朋友",
  shareHint: "认识正在赶截止日期的人？把这个发给他。",

  trialCoversBadge: (days: number, date: string) =>
    `${days} 天试用，今天开始能覆盖到 ${date}`,
  freeTierBadge: "免费版——没有试用倒计时，没有续费日期",
  tooShortBadge: (days: number, end: string, short: number, deadline: string) =>
    `${days} 天试用，今天开始到 ${end} 结束——比你 ${deadline} 的截止日期差 ${short} 天`,
  cardRequired: "需要绑卡",
  noCardNeeded: "不用绑卡",
  cardUnknown: "⚠ 绑卡要求未核实——可能仍需绑卡",
  unknownUnderNoCard:
    "它出现在「不用绑卡」筛选里，只是因为绑卡要求未核实——与确认不用绑卡的工具不同，注册时可能仍会要求绑卡。",
  autoRenewTrial: (date: string) =>
    `试用后自动续费——今天开始的话，请在 ${date} 之前取消`,
  autoRenewPaid: "升级付费版后会自动续费",
  autoRenewUnknown: "自动续费未知——注册前请先检查",
  trialUnverified: "⚠ 试用未核实——注册前请在官网页确认",
  noAutoRenewal: "不会自动续费",
  priceUnknown: "试用后价格未知——请查看定价页。",
  priceLine: (parts: string) => `试用之后：${parts}——完整定价见注册页。`,
  pricePaidLine: (parts: string) =>
    `付费版 ${parts} 起——上面的免费版不花钱；完整定价见注册页。`,
  priceFrom: (usd: string) => `$${usd} 起`,
  priceApprox: (converted: string) => `约 ${converted}`,
  studentPlan: "学生计划：",
  detailsSummary: "试用详情和注意事项",
  includes: "包含：",
  watchOut: "注意：",
  verifiedSource: (date: string) => `已于 ${date} 对照官网定价页核实。`,
  source: "来源",
  signUpAt: (name: string) => `去 ${name} 注册`,
  remindButton: "提醒我 / 日历",

  reminderIntro: (name: string) =>
    `我们会在你的 ${name} 试用续费前一天发邮件提醒你——赶得及在下面的续费日期之前取消，一分钱不用付。`,
  emailLabel: "邮箱",
  startDateLabel: "试用开始日期",
  renewsOn: (days: number, date: string) =>
    `${days} 天试用将于 ${date} 续费。我们会在前一天发邮件提醒你。`,
  pickStart: "选你开始试用的那天。",
  errEmail: "请输入有效的邮箱地址。",
  errStartPast: "试用开始日期不能早于今天。",
  reminderPrivacy: "隐私：你的邮箱只用于这一次提醒——不建账号、不发营销、绝不出售。",
  webRemindUnknown:
    "试用天数未核实，暂时没法设最晚取消提醒——请先在官网页确认试用天数。",
  saveReminder: "保存续费提醒",
  saving: "保存中…",
  savedConvex: (name: string, date: string) =>
    `已保存。你的 ${name} 试用将于 ${date} 续费——我们会在前一天发邮件提醒你及时取消。`,
  savedDevice: (name: string, date: string) =>
    `已保存在这台设备上（服务器连不上，这次没有邮件）。你的 ${name} 试用将于 ${date} 续费——请自己在前一天设一个日历提醒。`,
  calendarExportLabel: (cancelBy: string) =>
    `或者把最晚取消日期（${cancelBy}）放进你的日历——不用邮箱：`,
  calendarDownloadIcs: "下载 .ics",
  calendarGoogle: "加到 Google 日历",

  aiSearching: "AI 正在思考并联网搜索对口的免费试用\u2026",
  aiStepKeywords: "提炼你的确切关键词",
  aiStepWeb: "联网搜索免费试用",
  aiStepTerms: "在官网页核对试用条款",
  aiSearchingHint: "下方工具库结果即时显示——联网结果好了会自动合并进来。",
  aiUnderstood: (task: string) => `AI 理解：${task}`,
  aiKeywords: "关键词",
  aiWebBadge: "联网实时找到",
  aiLibraryBadge: "已核实工具库",
  aiMatchedTags: (tags: string) => `匹配：${tags}`,
  aiTermsPageChecked: (date: string) => `条款已在官网页核对 \u00b7 ${date}`,
  aiTermsSearchOnly: (date: string) =>
    `来自 ${date} 联网搜索\u2014\u2014注册前请在官网页确认条款`,
  aiTrialUnknown: "试用天数未核实\u2014\u2014请看官网页",
  aiPriceAfter: (price: string) => `试用后：${price}`,
  aiSearchFailed: "这次联网 AI 搜索没返回\u2014\u2014下面显示已核实工具库结果。",
  aiNoExact: "已核实工具库里没有完全对口的\u2014\u2014联网结果排在前面。",

  qrShow: "分享二维码",
  qrScan: "扫码打开 TrialCover",
  qrDownload: "下载二维码 (SVG)",
  linkCopied: "链接已复制",
  shareTitle: "TrialCover — 能覆盖你截止日期的免费试用",
  shareText:
    "告诉它你的截止日期，它找出能覆盖到那天的免费试用，并标清绑卡和自动续费的坑",
};

export const STRINGS: Record<Lang, Strings> = { en, zh };

interface LanguageState {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Strings;
}

const LanguageContext = createContext<LanguageState>({
  lang: "en",
  setLang: () => {},
  t: en,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Prerender + first client render are English (no hydration
  // mismatch); the saved/browser language applies right after mount.
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    let initial: Lang | null = null;
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "en" || saved === "zh") initial = saved;
    } catch {
      // Storage unavailable: fall through to browser language.
    }
    if (initial === null) {
      initial = navigator.language.toLowerCase().startsWith("zh")
        ? "zh"
        : "en";
    }
    setLangState(initial);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    document.title = STRINGS[lang].shareTitle;
  }, [lang]);

  function setLang(next: Lang) {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // Choice still applies for this session.
    }
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: STRINGS[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageState {
  return useContext(LanguageContext);
}

// Header EN / 中文 toggle.
export function LanguageToggle() {
  const { lang, setLang } = useLanguage();
  const options: { id: Lang; label: string }[] = [
    { id: "en", label: "EN" },
    { id: "zh", label: "中文" },
  ];
  return (
    <div
      className="flex items-center rounded-lg border border-line p-0.5"
      role="group"
      aria-label="Language / 语言"
    >
      {options.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={lang === id}
          onClick={() => setLang(id)}
          className={`body-5 rounded-md px-2.5 py-1 transition-colors duration-300 ${
            lang === id
              ? "bg-accent text-ink"
              : "text-muted hover:text-white"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
