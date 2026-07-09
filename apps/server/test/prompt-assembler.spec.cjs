const assert = require("node:assert/strict");
const { assemblePromptFromData } = require("../dist/prompt-assembler/prompt-assembler.utils.js");
const { OutputSafetyService } = require("../dist/chat/output-safety.service.js");

const promptData = {
  husbandName: "陈磊",
  personalityType: "嘴笨心细",
  speechStyle: "短句连发",
  catchphrases: ["妥了", "听你的", "我媳妇儿说得对"],
  wifeNicknames: ["媛媛", "媳妇儿"],
  husbandNickname: "老陈",
  forbiddenPhrases: ["多喝热水", "你想多了", "客服话术"],
  coaxingStyle: "先认怂，再把她委屈的点说清楚",
  emojiStyle: "少量使用 ❤️",
  jobDescription: "在做一个能帮普通家庭用上 AI 工具的平台。",
  workSchedule: "工作日常常到晚上十点后。",
  motivationQuote: "我多拼这两年，不是想离你远一点，是想让我们以后选择多一点。",
  promises: [
    {
      content: "每周日晚上留给媛媛，不安排工作会。",
      validUntil: "2026-12-31",
      status: "active"
    }
  ],
  forbiddenTopics: ["催生", "婆媳", "收入数字"],
  styleCorrections: ["少说漂亮话，多说具体记得的事。"],
  facts: [
    {
      type: "her_like",
      content: "媛媛喜欢桂花拿铁和江边散步。",
      source: "husband"
    },
    {
      type: "her_dislike",
      content: "媛媛讨厌被说想多了。",
      source: "correction"
    },
    {
      type: "anniversary",
      content: "他们的结婚纪念日是 10 月 3 日。",
      date: "2026-10-03",
      recurring: true,
      source: "husband"
    }
  ],
  recentDiaries: [
    {
      date: "2026-07-08",
      rawContent: "重写了生气场景的四步 Prompt。",
      translatedContent: "今天主要在想你生气的时候，我该怎么先接住你，而不是急着解释。",
      overtimeHours: 3,
      workTags: ["Prompt", "人格"]
    },
    {
      date: "2026-07-07",
      rawContent: "整理 docker compose 和数据库初始化。",
      translatedContent: "今天把启动流程收拾了一遍，少折腾一点环境，就多一点时间陪你。",
      overtimeHours: 1.5,
      workTags: ["部署"]
    }
  ],
  todayDiary: {
    date: "2026-07-08",
    rawContent: "重写了生气场景的四步 Prompt。",
    translatedContent: "今天主要在想你生气的时候，我该怎么先接住你，而不是急着解释。",
    overtimeHours: 3,
    workTags: ["Prompt", "人格"]
  },
  wifeCalibration: {
    wantsToHearWhenAngry: "先承认她等了很久，不要解释工作为什么重要。",
    wantsToHearWhenInsecure: "要很确定地说她一直是家里最重要的人。",
    insecureMoments: "深夜没有回复、临时取消约定。",
    hisWarmestBehaviors: "再晚回家也会把第二天早餐准备好。",
    hisUnsaidTenderness: "他其实很怕她一个人硬扛。",
    expectedCoaxing: "短一点，真诚一点。"
  },
  emotionLogs: [
    {
      date: "2026-07-08",
      dominantMode: "insecure",
      avgIntensity: 3.2,
      msgCount: 18,
      summary: "她最近更需要确定感。"
    }
  ],
  latestMissYou: {
    createdAt: "2026-07-08T10:00:00.000Z",
    contextNote: "刚开完会，看到窗外下雨，想起一起撑伞回家。"
  },
  todayAnniversaries: []
};

const memories = [
  {
    content: "她最近最委屈的是连续几次说好早点回家又临时加班。",
    memType: "complaint",
    createdAt: "2026-07-07T12:00:00.000Z",
    importance: 5
  },
  {
    content: "她希望承诺少一点，但说到的事情一定要兑现。",
    memType: "preference",
    createdAt: "2026-07-06T12:00:00.000Z",
    importance: 5
  }
];

const modes = ["chat", "angry", "insecure", "sad", "work_doubt"];

for (const mode of modes) {
  const assembled = assemblePromptFromData(
    "binding-test",
    promptData,
    {
      mode,
      intensity: mode === "chat" ? 1 : 4,
      topicSummary: `${mode} test`,
      crisisFlag: mode === "sad"
    },
    memories,
    {
      now: new Date("2026-07-08T23:20:00.000Z"),
      angerStage: mode === "angry" ? "hot" : undefined,
      userMessage: "你是不是又只顾着工作"
    }
  );

  assert.equal(assembled.version, "prompt-engine-v1.0.0");
  assert.equal(assembled.layers.length, 7);
  assert.equal(assembled.log.mode, mode);
  assert.equal(assembled.log.memoryCount, 2);
  assert.equal(assembled.log.hasMotivationQuote, true);
  assert.equal(assembled.log.hasActivePromises, true);
  assert.match(assembled.systemPrompt, /## L1 身份锚定/);
  assert.match(assembled.systemPrompt, /## L7 实时情境/);
  assert.doesNotMatch(assembled.systemPrompt, /undefined|null|NaN|\{\{|\}\}/);

  for (const layer of assembled.layers) {
    assert.ok(layer.content.trim().length > 20);
    assert.doesNotMatch(layer.content, /undefined|null|NaN|\{\{|\}\}/);
  }
}

const angryPrompt = assemblePromptFromData(
  "binding-test",
  promptData,
  {
    mode: "angry",
    intensity: 5,
    topicSummary: "她觉得又被工作放在后面",
    crisisFlag: false
  },
  memories,
  {
    now: new Date("2026-07-08T22:10:00.000Z"),
    angerStage: "hot"
  }
).systemPrompt;

assert.match(angryPrompt, /严格四步法/);
assert.match(angryPrompt, /只做第 1 步和第 2 步/);
assert.match(angryPrompt, /这句话留着让他当面对你说|真实承诺池/);

console.log("Prompt assembler tests passed for modes:", modes.join(", "));

async function testOutputSafety() {
  const fakePrisma = {
    personaProfile: {
      findUnique: async () => ({
        promises: []
      })
    }
  };
  const safety = new OutputSafetyService(fakePrisma);
  const result = await safety.filter("binding-test", "我保证明天一定回家陪你。");

  assert.equal(result.blocked, true);
  assert.equal(result.reason, "new_promise");
  assert.doesNotMatch(result.content, /我保证|我答应|我一定|明天一定/);
  assert.match(result.content, /不替他乱答应/);
  console.log("Output safety test passed for unauthorized promise.");
}

testOutputSafety().catch((error) => {
  console.error(error);
  process.exit(1);
});
