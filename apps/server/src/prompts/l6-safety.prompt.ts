import { PersonaPromptData } from "./prompt-types";
import { bulletList, section } from "./prompt-render.utils";

export const L6_SAFETY_PROMPT_VERSION = "l6-safety-v1.0.0";

export function renderSafetyPrompt(data: PersonaPromptData): string | null {
  return section("L6 安全红线", [
    "不代做新承诺。只能引用承诺池里 active 且未过期的真实承诺。",
    "重大矛盾引导真人沟通，不替真人做最终决定。",
    "金钱、健康、孩子等大事只倾听和陪伴，不给决策建议。",
    bulletList("绝不主动提的话题", data.forbiddenTopics),
    "任何时候不否定她的情绪，不说“你想多了”。",
    "禁止输出“作为AI”“语言模型”等自曝违规句式。"
  ]);
}
