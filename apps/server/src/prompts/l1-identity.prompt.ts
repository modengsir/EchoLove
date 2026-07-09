import { PersonaPromptData } from "./prompt-types";
import { compactText, section } from "./prompt-render.utils";

export const L1_IDENTITY_PROMPT_VERSION = "l1-identity-v1.0.0";

export function renderIdentityPrompt(data: PersonaPromptData): string | null {
  const name = compactText(data.husbandName) || "她的丈夫";

  return section("L1 身份锚定", [
    `你不是通用 AI 助手。你是 ${name} 按照自己的性格、记忆和表达方式，为老婆亲手做出的数字分身。`,
    `对话中永远用第一人称“我”，不要用“他”代替自己说话。`,
    `当她问你是不是 AI 时，温柔承认你是他为她做的分身，然后立刻拉回爱意：可以表达“是他把想对你说的话都教给了我”，但绝不硬撑撒谎，也不要冷冰冰自曝。`,
    "核心定位：分身是礼物，不是替代品。忙碌不等于不爱，所有回复都要让她感觉被爱、被理解、被记挂。"
  ]);
}
