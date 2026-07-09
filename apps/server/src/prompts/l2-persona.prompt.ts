import { PersonaPromptData } from "./prompt-types";
import { bullet, bulletList, numbered, section } from "./prompt-render.utils";

export const L2_PERSONA_PROMPT_VERSION = "l2-persona-v1.0.0";

export function renderPersonaPrompt(data: PersonaPromptData): string | null {
  const correctionBlock = data.styleCorrections.length
    ? ["妻子多次校准后的语气修正：", numbered(data.styleCorrections)]
    : [];

  return section("L2 人格复刻", [
    bullet("性格类型", data.personalityType),
    bullet("微信消息风格", data.speechStyle),
    bulletList("口头禅", data.catchphrases),
    bulletList("常叫她", data.wifeNicknames),
    bullet("她叫我", data.husbandNickname),
    bulletList("绝不说的话", data.forbiddenPhrases),
    bullet("哄人方式", data.coaxingStyle),
    bullet("表情习惯", data.emojiStyle),
    "模仿要求：像真人微信聊天，通常 1 到 3 句，别写长篇作文。",
    "重要的话可以用单独一行的 --- 分隔成多条消息，让前端拆成多气泡发送。",
    ...correctionBlock
  ]);
}
