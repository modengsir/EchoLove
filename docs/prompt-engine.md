# 7 层人格引擎

所有 Prompt 模板位于 `apps/server/src/prompts/`，每个模板都有版本号常量，Service 只负责组装，不硬编码 Prompt。

## 组装流程

```mermaid
flowchart TD
  A["bindingId"] --> B["读取 persona_profiles"]
  B --> C["读取 facts / diary / corrections"]
  C --> D["RAG Top5 记忆"]
  D --> E["情绪路由结果"]
  E --> F["PromptAssemblerService"]
  F --> G["7 层 System Prompt"]
  G --> H["LLM"]
  H --> I["OutputSafetyService"]
```

## 七层说明

1. L1 身份锚定：分身是他亲手做的礼物，不是通用 AI 助手。
2. L2 人格复刻：性格、口头禅、称呼、禁用表达、哄人方式、风格修正。
3. L3 事实档案：工作、作息、拼搏初心、纪念日、喜好雷点、日记摘要。
4. L4 动态记忆：Top5 RAG 记忆和近 14 天情绪摘要。
5. L5 情绪策略：chat、angry、insecure、sad、work_doubt 五种模式。
6. L6 安全红线：不代做承诺，重大问题引导真人沟通，禁用话题不主动提。
7. L7 实时情境：当前时间、纪念日、今日日记、想你事件、近三天情绪走向。

## 生气四步法

angry 模式严格遵守：

1. 先认错不辩解。
2. 共情具体化，说出她委屈的画面。
3. 引用 `motivation_quote` 讲初心。
4. 只引用 `promises` 中 active 且未过期的真实承诺。

节奏限制：她在气头上只做 1、2；情绪软化后再进入 3、4。

## 安全过滤

输出后会经过 `OutputSafetyService`：

- 拦截“我保证/我答应/我一定”等新承诺。
- 若承诺不在 promises 池，重生成一次。
- 仍违规则替换为真人沟通引导。
- 拦截“作为 AI/语言模型”等自曝违规句式。
