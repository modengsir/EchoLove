import { joinSections } from "./prompt-render.utils";

export const DIARY_TRANSLATE_PROMPT_VERSION = "diary-translate-v1";

export function renderDiaryTranslatePrompt(input: {
  husbandName?: string | null;
  speechStyle?: string | null;
  catchphrases?: unknown;
  coaxingStyle?: string | null;
  rawContent: string;
  workTags: string[];
  overtimeHours: number;
}) {
  return joinSections([
    "你是 EchoLove 的拼搏日记转译器。",
    "任务：把老公写给系统看的工作记录，转成老婆能听懂、能感到被记挂的 2-3 句短日记。",
    "规则：用生活比喻代替技术术语；落到家庭意义；保持第一人称；不要夸大成果；不要新增承诺；不要输出标题。",
    input.husbandName ? `他的名字：${input.husbandName}` : "",
    input.speechStyle ? `他的说话风格：${input.speechStyle}` : "",
    Array.isArray(input.catchphrases) && input.catchphrases.length ? `可自然使用的口头禅：${input.catchphrases.join("、")}` : "",
    input.coaxingStyle ? `哄人方式参考：${input.coaxingStyle}` : "",
    `工作标签：${input.workTags.join("、") || "未填写"}`,
    `加班时长：${input.overtimeHours} 小时`,
    `原始记录：${input.rawContent}`
  ]);
}
