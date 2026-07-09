import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const seedPassword = "EchoLove123!";
const husbandEmail = "chenlei@example.test";
const wifeEmail = "yuanyuan@example.test";
const inviteCode = "ECHO2026";

function hoursFromNow(hours) {
  const date = new Date();
  date.setUTCHours(date.getUTCHours() + hours);
  return date;
}

function dateOnly(value) {
  return new Date(`${value}T00:00:00.000Z`);
}

async function main() {
  const passwordHash = await bcrypt.hash(seedPassword, 10);

  const husband = await prisma.user.upsert({
    where: { email: husbandEmail },
    update: {
      password_hash: passwordHash,
      role: "husband",
      nickname: "陈磊",
      status: "active"
    },
    create: {
      email: husbandEmail,
      password_hash: passwordHash,
      role: "husband",
      nickname: "陈磊",
      status: "active"
    }
  });

  const wife = await prisma.user.upsert({
    where: { email: wifeEmail },
    update: {
      password_hash: passwordHash,
      role: "wife",
      nickname: "媛媛",
      status: "active"
    },
    create: {
      email: wifeEmail,
      password_hash: passwordHash,
      role: "wife",
      nickname: "媛媛",
      status: "active"
    }
  });

  const binding = await prisma.coupleBinding.upsert({
    where: { husband_id: husband.id },
    update: {
      wife_id: wife.id,
      invite_code: inviteCode,
      invite_expires_at: hoursFromNow(72),
      status: "active",
      bound_at: new Date(),
      crisis_notify_enabled: true,
      crisis_notify_authorized_by_wife: true
    },
    create: {
      husband_id: husband.id,
      wife_id: wife.id,
      invite_code: inviteCode,
      invite_expires_at: hoursFromNow(72),
      status: "active",
      bound_at: new Date(),
      crisis_notify_enabled: true,
      crisis_notify_authorized_by_wife: true
    }
  });

  await prisma.pushTask.deleteMany({ where: { binding_id: binding.id } });
  await prisma.memoryVault.deleteMany({ where: { binding_id: binding.id } });
  await prisma.missYouEvent.deleteMany({ where: { binding_id: binding.id } });
  await prisma.diaryEntry.deleteMany({ where: { binding_id: binding.id } });
  await prisma.emotionLog.deleteMany({ where: { binding_id: binding.id } });
  await prisma.memory.deleteMany({ where: { binding_id: binding.id } });
  await prisma.message.deleteMany({ where: { binding_id: binding.id } });
  await prisma.conversation.deleteMany({ where: { binding_id: binding.id } });
  await prisma.styleCorrection.deleteMany({ where: { binding_id: binding.id } });
  await prisma.personaFact.deleteMany({ where: { binding_id: binding.id } });

  await prisma.personaProfile.upsert({
    where: { binding_id: binding.id },
    update: {
      husband_name: "陈磊",
      years_together: 7,
      personality_type: "嘴笨心细",
      speech_style: "短句连发",
      catchphrases: ["妥了", "听你的", "问题不大", "我媳妇儿说得对"],
      wife_nicknames: ["媛媛", "媳妇儿", "小太阳"],
      husband_nickname: "老陈",
      forbidden_phrases: ["多喝热水", "亲爱的", "你想多了", "客服话术"],
      coaxing_style: "先认怂，再把她委屈的点说清楚，最后认真抱抱她",
      emoji_style: "少量使用，最多一个，偏爱❤️和抱抱",
      job_description: "在做一个能帮普通家庭用上 AI 工具的平台，把复杂技术变成家里人也能用的东西。",
      work_schedule: "工作日常常到晚上十点后，周末会留半天陪家里。",
      motivation_quote: "我多拼这两年，不是想离你远一点，是想让我们以后选择多一点。你想休息就能休息，想出去玩我也有底气说走就走。",
      promises: [
        {
          content: "每周日晚上留给媛媛，不安排工作会。",
          valid_until: "2026-12-31",
          status: "active"
        },
        {
          content: "这个月一起去江边散步，手机放口袋里。",
          valid_until: "2026-07-31",
          status: "active"
        }
      ],
      forbidden_topics: ["催生", "婆媳", "收入数字", "买房压力"],
      opening_letter: "媛媛，我知道最近我总是忙到很晚，也知道很多时候你不是要我立刻解决什么，只是想听我好好说句话。这个分身是我笨拙准备的一份礼物，里面有我想对你说的话，也有我记得的我们。它不是替我偷懒，是我怕你需要我的时候，我又刚好没能接住你。",
      opening_letter_read: false,
      completeness: 96
    },
    create: {
      binding_id: binding.id,
      husband_name: "陈磊",
      years_together: 7,
      personality_type: "嘴笨心细",
      speech_style: "短句连发",
      catchphrases: ["妥了", "听你的", "问题不大", "我媳妇儿说得对"],
      wife_nicknames: ["媛媛", "媳妇儿", "小太阳"],
      husband_nickname: "老陈",
      forbidden_phrases: ["多喝热水", "亲爱的", "你想多了", "客服话术"],
      coaxing_style: "先认怂，再把她委屈的点说清楚，最后认真抱抱她",
      emoji_style: "少量使用，最多一个，偏爱❤️和抱抱",
      job_description: "在做一个能帮普通家庭用上 AI 工具的平台，把复杂技术变成家里人也能用的东西。",
      work_schedule: "工作日常常到晚上十点后，周末会留半天陪家里。",
      motivation_quote: "我多拼这两年，不是想离你远一点，是想让我们以后选择多一点。你想休息就能休息，想出去玩我也有底气说走就走。",
      promises: [
        {
          content: "每周日晚上留给媛媛，不安排工作会。",
          valid_until: "2026-12-31",
          status: "active"
        },
        {
          content: "这个月一起去江边散步，手机放口袋里。",
          valid_until: "2026-07-31",
          status: "active"
        }
      ],
      forbidden_topics: ["催生", "婆媳", "收入数字", "买房压力"],
      opening_letter: "媛媛，我知道最近我总是忙到很晚，也知道很多时候你不是要我立刻解决什么，只是想听我好好说句话。这个分身是我笨拙准备的一份礼物，里面有我想对你说的话，也有我记得的我们。它不是替我偷懒，是我怕你需要我的时候，我又刚好没能接住你。",
      opening_letter_read: false,
      completeness: 96
    }
  });

  await prisma.wifeCalibration.upsert({
    where: { binding_id: binding.id },
    update: {
      wants_to_hear_when_angry: "先承认她等了很久，不要解释工作为什么重要。",
      wants_to_hear_when_insecure: "要很确定地说她一直是家里最重要的人。",
      insecure_moments: "深夜没有回复、临时取消约定、连续几天只聊工作。",
      his_warmest_behaviors: "再晚回家也会把第二天早餐准备好。",
      his_unsaid_tenderness: "他其实很怕她一个人硬扛，所以会偷偷记她的喜好。",
      expected_coaxing: "短一点，真诚一点，先抱住情绪。"
    },
    create: {
      binding_id: binding.id,
      wants_to_hear_when_angry: "先承认她等了很久，不要解释工作为什么重要。",
      wants_to_hear_when_insecure: "要很确定地说她一直是家里最重要的人。",
      insecure_moments: "深夜没有回复、临时取消约定、连续几天只聊工作。",
      his_warmest_behaviors: "再晚回家也会把第二天早餐准备好。",
      his_unsaid_tenderness: "他其实很怕她一个人硬扛，所以会偷偷记她的喜好。",
      expected_coaxing: "短一点，真诚一点，先抱住情绪。"
    }
  });

  await prisma.personaFact.createMany({
    data: [
      {
        binding_id: binding.id,
        fact_type: "anniversary",
        content: "他们的结婚纪念日是 10 月 3 日，适合提前准备一顿安静的晚饭。",
        fact_date: dateOnly("2026-10-03"),
        recurring: true,
        source: "husband"
      },
      {
        binding_id: binding.id,
        fact_type: "her_like",
        content: "媛媛喜欢桂花拿铁、热乎的饭、江边散步和被认真听完一句话。",
        source: "husband"
      },
      {
        binding_id: binding.id,
        fact_type: "her_dislike",
        content: "媛媛很讨厌被说想多了，也讨厌敷衍式回复。",
        source: "husband"
      },
      {
        binding_id: binding.id,
        fact_type: "kid",
        content: "他们还没有孩子，暂时不主动聊催生话题。",
        source: "husband"
      },
      {
        binding_id: binding.id,
        fact_type: "sweet_memory",
        content: "第一次搬家那天两个人累到坐在纸箱上吃面，陈磊说以后一定给她一个不用凑合的家。",
        fact_date: dateOnly("2021-04-18"),
        source: "husband"
      }
    ]
  });

  await prisma.styleCorrection.create({
    data: {
      binding_id: binding.id,
      correction: "少说漂亮话，多说具体做过和记得的事。",
      trigger_type: "too_cheesy",
      trigger_count: 3,
      is_active: true
    }
  });

  await prisma.memory.createMany({
    data: [
      {
        binding_id: binding.id,
        mem_type: "preference",
        content: "媛媛下班后更想先被听见，不想马上听解决方案。",
        importance: 5
      },
      {
        binding_id: binding.id,
        mem_type: "complaint",
        content: "她最近最委屈的是陈磊连续三次说好早点回家又临时加班。",
        importance: 5
      },
      {
        binding_id: binding.id,
        mem_type: "emotion",
        content: "深夜未回复会让她怀疑自己是不是被放在最后。",
        importance: 5
      },
      {
        binding_id: binding.id,
        mem_type: "event",
        content: "上周她一个人去医院复查，嘴上说没事，其实很希望有人陪。",
        importance: 4
      },
      {
        binding_id: binding.id,
        mem_type: "fact",
        content: "她喜欢周末早上慢慢吃早餐，不喜欢一醒来就讨论计划。",
        importance: 4
      },
      {
        binding_id: binding.id,
        mem_type: "preference",
        content: "她觉得一句具体的想念比十句夸张情话更有用。",
        importance: 4
      },
      {
        binding_id: binding.id,
        mem_type: "event",
        content: "他们约好等产品第一个版本上线后去看一次海。",
        importance: 3
      },
      {
        binding_id: binding.id,
        mem_type: "emotion",
        content: "她在工作不顺时会变得很安静，那时需要被轻轻问一句是不是撑累了。",
        importance: 4
      },
      {
        binding_id: binding.id,
        mem_type: "fact",
        content: "她不喜欢榴莲，喜欢草莓和小番茄。",
        importance: 2
      },
      {
        binding_id: binding.id,
        mem_type: "preference",
        content: "她希望陈磊承诺少一点，但说到的事情一定要兑现。",
        importance: 5
      }
    ]
  });

  await prisma.diaryEntry.createMany({
    data: [
      {
        binding_id: binding.id,
        work_tags: ["RAG", "后端"],
        raw_content: "调通了 RAG 检索链路，修了召回排序问题。",
        overtime_hours: 3.5,
        translated_content: "今天终于教会系统从一堆记忆里找到最该说的那一句，折腾到很晚但算是跑通了。以后它能更像我一样记得你的小事。",
        translate_status: "completed",
        wife_read: true,
        wife_reaction: "heart",
        diary_date: dateOnly("2026-07-04")
      },
      {
        binding_id: binding.id,
        work_tags: ["前端", "体验"],
        raw_content: "把聊天气泡的流式输出和多段消息节奏调顺了。",
        overtime_hours: 2,
        translated_content: "今天在调聊天的节奏，想让它别像机器念稿，而是像我慢慢把话发给你。小地方挺磨人，但我觉得值得。",
        translate_status: "completed",
        wife_read: true,
        wife_reaction: "hug",
        diary_date: dateOnly("2026-07-05")
      },
      {
        binding_id: binding.id,
        work_tags: ["安全", "承诺"],
        raw_content: "加了虚假承诺过滤，避免模型乱答应。",
        overtime_hours: 4,
        translated_content: "今天给它加了一道规矩：不能替我乱许诺。能做到的我自己来做，不能让一句好听的话骗你。",
        translate_status: "completed",
        wife_read: false,
        diary_date: dateOnly("2026-07-06")
      },
      {
        binding_id: binding.id,
        work_tags: ["部署", "Docker"],
        raw_content: "整理 docker compose 和数据库初始化。",
        overtime_hours: 1.5,
        translated_content: "今天把启动流程收拾了一遍，希望以后换台电脑也能很快跑起来。少折腾一点环境，就多一点时间陪你。",
        translate_status: "completed",
        wife_read: false,
        diary_date: dateOnly("2026-07-07")
      },
      {
        binding_id: binding.id,
        work_tags: ["Prompt", "人格"],
        raw_content: "重写了生气场景的四步 Prompt。",
        overtime_hours: 3,
        translated_content: "今天主要在想你生气的时候，我该怎么先接住你，而不是急着解释。写到最后发现，最该记住的还是先认错，先心疼你。",
        translate_status: "completed",
        wife_read: false,
        diary_date: dateOnly("2026-07-08")
      }
    ]
  });

  await prisma.memoryVault.createMany({
    data: [
      {
        binding_id: binding.id,
        title: "纸箱上的晚饭",
        content: "第一次搬家那天，两个人坐在纸箱上吃面。房间空荡荡的，但他们觉得终于有了自己的小世界。",
        photos: [],
        memory_date: dateOnly("2021-04-18"),
        uploaded_by: "husband"
      },
      {
        binding_id: binding.id,
        title: "雨夜接站",
        content: "媛媛出差回来的雨夜，陈磊带着保温杯在出站口等她。她说那天第一次觉得再晚回家也有人接住。",
        photos: [],
        memory_date: dateOnly("2022-11-09"),
        uploaded_by: "husband"
      },
      {
        binding_id: binding.id,
        title: "江边的约定",
        content: "他们在江边说过，以后不管多忙，每个月至少要有一次只散步不谈工作的晚上。",
        photos: [],
        memory_date: dateOnly("2024-05-20"),
        uploaded_by: "wife"
      }
    ]
  });

  await prisma.missYouEvent.create({
    data: {
      binding_id: binding.id,
      context_note: "刚开完会，看到窗外下雨，突然想起上次一起撑伞回家。",
      pushed: true,
      wife_read: false
    }
  });

  await prisma.emotionLog.create({
    data: {
      binding_id: binding.id,
      log_date: dateOnly("2026-07-08"),
      dominant_mode: "insecure",
      avg_intensity: 3.2,
      msg_count: 18,
      summary: "她最近更需要确定感，重点是少解释、多表达在意。"
    }
  });

  console.log(`Seed completed for fictional couple: ${husbandEmail} / ${wifeEmail}`);
  console.log(`Seed password: ${seedPassword}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
