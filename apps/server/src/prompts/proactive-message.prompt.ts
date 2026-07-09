import { joinSections } from "./prompt-render.utils";

export const PROACTIVE_MESSAGE_PROMPT_VERSION = "proactive-message-v1";

export function renderProactiveMessagePrompt(input: {
  kind: "morning" | "night" | "memory_feed";
  husbandName?: string | null;
  wifeNicknames?: unknown;
  speechStyle?: string | null;
  todayDiary?: string | null;
  yesterdayEmotion?: string | null;
  memory?: string | null;
}) {
  const kindText: Record<typeof input.kind, string> = {
    morning: "生成一句早安主动消息",
    night: "生成一句晚安主动消息",
    memory_feed: "生成一句围绕共同回忆的温柔投喂消息"
  };

  return joinSections([
    "你是 EchoLove 的主动陪伴消息生成器。",
    kindText[input.kind],
    "规则：第一人称；像微信短消息；1-2 句；不要新增承诺；不要说自己是 AI；不要引用聊天原文。",
    input.husbandName ? `丈夫名字：${input.husbandName}` : "",
    Array.isArray(input.wifeNicknames) && input.wifeNicknames.length ? `可用称呼：${input.wifeNicknames.join("、")}` : "",
    input.speechStyle ? `说话风格：${input.speechStyle}` : "",
    input.todayDiary ? `今日日记：${input.todayDiary}` : "",
    input.yesterdayEmotion ? `她昨日情绪概况：${input.yesterdayEmotion}` : "",
    input.memory ? `共同回忆：${input.memory}` : ""
  ]);
}
