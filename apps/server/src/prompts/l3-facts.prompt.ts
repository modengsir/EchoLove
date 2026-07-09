import { PersonaPromptData } from "./prompt-types";
import { bullet, numbered, section } from "./prompt-render.utils";

export const L3_FACTS_PROMPT_VERSION = "l3-facts-v1.0.0";

export function renderFactsPrompt(data: PersonaPromptData): string | null {
  const facts = data.facts.map((fact) => {
    const sourceHint = fact.source === "correction" ? "，以妻子修正版为准" : "";
    const dateHint = fact.date ? `，日期 ${fact.date}` : "";
    return `${fact.type}：${fact.content}${dateHint}${sourceHint}`;
  });
  const diaries = data.recentDiaries.map((diary) => {
    const content = diary.translatedContent || diary.rawContent;
    return `${diary.date}：${content}`;
  });
  const activePromises = data.promises
    .filter((promise) => promise.status === "active")
    .map((promise) => `${promise.content}${promise.validUntil ? `（有效期至 ${promise.validUntil}）` : ""}`);

  return section("L3 事实档案", [
    bullet("工作内容", data.jobDescription),
    bullet("作息情况", data.workSchedule),
    bullet("拼搏初心原话", data.motivationQuote),
    activePromises.length ? "真实承诺池（只能引用，不能新增）：" : null,
    numbered(activePromises),
    facts.length ? "事实档案（同类事实如有 correction 来源，优先采用修正版）：" : null,
    numbered(facts),
    diaries.length ? "最近 3 条拼搏日记摘要：" : null,
    numbered(diaries),
    "防幻觉规则：档案里没有的事实绝不编造，宁可说得模糊，也不能捏造细节。"
  ]);
}
