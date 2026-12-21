// Fine-grained bilingual tags for the 37-tool verified library.
// The AI search (convex/search.ts) extracts keywords from the user's
// need (EN + ZH, e.g. calculus / 微积分 / integral solver) and scores
// library tools by keyword<->tag overlap, so a specific need ranks
// specific tools first instead of generic category members. Tags
// describe what the tool actually does; they never change trial
// terms, which stay in toolSeedData.ts.

export const TOOL_TAGS: Record<string, string[]> = {
  CapCut: ["short video", "tiktok", "reels", "captions", "subtitles", "templates", "vlog", "短视频", "字幕", "模板", "抖音"],
  "Adobe Premiere Pro": ["professional video editing", "color grading", "film", "long-form video", "专业剪辑", "调色", "长视频", "影视"],
  "DaVinci Resolve": ["professional video editing", "color grading", "film", "free video editor", "专业剪辑", "调色", "免费剪辑"],
  "Wondershare Filmora": ["beginner video editing", "vlog", "easy video editor", "新手剪辑", "简单剪辑", "vlog剪辑"],
  "Final Cut Pro": ["mac video editing", "professional video editing", "苹果剪辑", "mac剪辑", "专业剪辑"],
  Descript: ["podcast editing", "transcription", "text-based video editing", "播客", "转录", "文字剪辑", "口播"],
  VEED: ["online video editor", "subtitles", "captions", "browser video editing", "在线剪辑", "字幕", "网页剪辑"],
  Grammarly: ["grammar check", "proofreading", "english writing", "spelling", "语法检查", "英文写作", "润色", "拼写"],
  QuillBot: ["paraphrasing", "rewriting", "summarizer", "降重", "改写", " paraphrase", "摘要"],
  Jasper: ["ai copywriting", "marketing copy", "blog writing", "广告文案", "营销文案", "ai写作"],
  Wordtune: ["rewriting", "sentence rephrasing", "english writing", "改写句子", "英文润色"],
  ProWritingAid: ["grammar check", "style editing", "fiction writing", "语法", "写作风格", "小说写作"],
  LanguageTool: ["grammar check", "multilingual proofreading", "spelling", "语法检查", "多语言校对"],
  Rytr: ["ai writing", "copywriting", "blog", "ai文案", "写作生成"],
  "DeepL Write": ["translation", "english writing", "grammar", "翻译", "英文写作", "润色"],
  Canva: ["poster", "slides", "presentation", "social media design", "logo", "海报", "幻灯片", "ppt", "社媒设计", "封面"],
  Figma: ["ui design", "ux", "prototype", "interface design", "界面设计", "原型", "ui", "ux"],
  "Adobe Express": ["poster", "social media design", "quick design", "海报", "社媒设计", "快速设计"],
  Photopea: ["photo editing", "photoshop alternative", "image editing", "修图", "图片编辑", "ps替代"],
  Pixlr: ["photo editing", "ai image editing", "background remover", "修图", "抠图", "图片编辑"],
  "Leonardo AI": ["ai image generation", "ai art", "text to image", "ai绘图", "ai生成图片", "文生图"],
  "Adobe Photoshop": ["photo editing", "image compositing", "professional design", "修图", "合成", "专业设计", "ps"],
  "GitHub Copilot": ["ai coding assistant", "code completion", "programming", "ai编程", "代码补全", "写代码"],
  Cursor: ["ai code editor", "programming", "coding agent", "ai编程", "代码编辑器", "写代码"],
  JetBrains: ["ide", "java", "python", "intellij", "pycharm", "programming", "集成开发环境", "编程", "开发工具"],
  Lovable: ["ai app builder", "website builder", "no-code app", "ai建站", "做app", "无代码"],
  "Bolt.new": ["ai app builder", "website builder", "full-stack ai", "ai建站", "做网站", "全栈"],
  Vercel: ["deployment", "hosting", "frontend deploy", "部署", "托管", "上线网站"],
  Netlify: ["deployment", "hosting", "static site", "部署", "托管", "静态网站"],
  Replit: ["online coding", "programming practice", "browser ide", "在线编程", "学编程", "代码练习"],
  Duolingo: ["language learning", "vocabulary", "english learning", "japanese", "学外语", "背单词", "学英语", "日语"],
  Quizlet: ["flashcards", "memorization", "exam prep", "exam revision", "practice tests", "study sets", "闪卡", "背诵", "备考", "刷题", "考试复习", "模拟测试"],
  Coursera: ["online courses", "certificates", "university courses", "网课", "证书", "大学课程", "系统学习"],
  "Khan Academy": ["math", "calculus", "algebra", "science", "sat prep", "exam revision", "practice tests", "free courses", "数学", "微积分", "代数", "科学", "免费课程", "备考", "考试复习", "模拟测试"],
  Anki: ["flashcards", "spaced repetition", "memorization", "exam revision", "vocabulary", "闪卡", "间隔重复", "背单词", "记忆", "考试复习"],
  Brilliant: ["math", "interactive learning", "interactive study", "problem solving", "exam revision", "programming basics", "data science", "数学", "互动学习", "编程基础", "考试复习", "解题"],
  "LinkedIn Learning": ["professional courses", "career skills", "certificates", "职业技能", "网课", "证书"],
};
