export type QuestionType = "single" | "multi" | "text" | "textarea" | "nicknames" | "promises" | "anniversaries";

export interface QuestionConfig {
  id: string;
  step: number;
  title: string;
  subtitle?: string;
  field: string;
  type: QuestionType;
  required?: boolean;
  minLength?: number;
  placeholder?: string;
  options?: string[];
  customLabel?: string;
}

export const questionnaireSteps = [
  "你是什么样的人",
  "你怎么爱她",
  "你的忙碌与初心",
  "关于她",
  "你们的故事"
];

export const questionnaireQuestions: QuestionConfig[] = [
  {
    id: "q1",
    step: 0,
    title: "你是哪种老公？",
    field: "personality_type",
    type: "single",
    required: true,
    options: ["嘴笨心细", "直男真诚", "闷骚", "宠妻没空", "理性分析型"]
  },
  {
    id: "q2",
    step: 0,
    title: "你的微信消息风格？",
    field: "speech_style",
    type: "single",
    required: true,
    options: ["短句连发", "一句话说完", "偶尔长文", "表情包大户"]
  },
  {
    id: "q3",
    step: 0,
    title: "你的口头禅",
    field: "catchphrases",
    type: "multi",
    required: true,
    customLabel: "再补一句你常说的话",
    options: ["妥了", "听你的", "我媳妇儿说得对", "问题不大", "放心", "害没事"]
  },
  {
    id: "q4",
    step: 0,
    title: "你叫她什么？她叫你什么？",
    field: "wife_nicknames",
    type: "nicknames",
    required: true,
    options: ["媛媛", "媳妇儿", "老婆", "宝", "小朋友", "领导"]
  },
  {
    id: "q5",
    step: 0,
    title: "你绝不会说的话",
    field: "forbidden_phrases",
    type: "multi",
    required: true,
    customLabel: "再补一句雷区",
    options: ["多喝热水", "亲爱的", "土味情话", "客服话术", "你想多了"]
  },
  {
    id: "q6",
    step: 1,
    title: "你哄人的套路",
    field: "coaxing_style",
    type: "textarea",
    required: true,
    placeholder: "例如：先认怂，再说清楚她委屈在哪里，最后抱抱她。也可以写一次真实经历。"
  },
  {
    id: "q7",
    step: 1,
    title: "你表达爱意的方式",
    field: "love_expression",
    type: "multi",
    options: ["默默做事", "憋出戳心话", "买买买", "仪式感", "只对她话痨"]
  },
  {
    id: "q8",
    step: 1,
    title: "你的表情习惯",
    field: "emoji_style",
    type: "single",
    required: true,
    options: ["几乎不用", "偶尔一个", "爱发表情包", "喜欢爱心和抱抱", "看心情"]
  },
  {
    id: "q9",
    step: 1,
    title: "她最吃哪套？",
    field: "expected_coaxing_style",
    type: "single",
    options: ["撒娇装可怜", "霸道一点", "认错态度好", "幽默打岔", "深情一点"]
  },
  {
    id: "q10",
    step: 1,
    title: "吵架通常谁先低头？",
    field: "fight_first_low_head",
    type: "single",
    options: ["我先", "她先", "看事情", "嘴上都不低头但会行动", "我们很少吵"]
  },
  {
    id: "q11",
    step: 2,
    title: "你最近到底在忙什么？用她听得懂的话说",
    field: "job_description",
    type: "textarea",
    required: true,
    placeholder: "例如：我在做一个让普通家庭也能用上 AI 的工具，不是只写一堆她看不懂的代码。"
  },
  {
    id: "q12",
    step: 2,
    title: "你的作息，以及她最有意见的一条",
    field: "work_schedule",
    type: "textarea",
    required: true,
    placeholder: "例如：工作日常常到晚上十点后，她最不喜欢我临时说又要开会。"
  },
  {
    id: "q13",
    step: 2,
    title: "你这么拼，是为了什么？",
    subtitle: "这句话会在她哭着问“你是不是不爱我了”时，一字一句替你说出来。",
    field: "motivation_quote",
    type: "textarea",
    required: true,
    minLength: 20,
    placeholder: "例如：我多拼这两年，就是想让她以后想上班就上班，不想上就在家躺着。"
  },
  {
    id: "q14",
    step: 2,
    title: "你已经真实答应过她什么？",
    subtitle: "到期会提醒你兑现，分身只能引用这里的承诺。",
    field: "promises",
    type: "promises",
    required: true
  },
  {
    id: "q15",
    step: 2,
    title: "分身绝不主动碰的话题",
    field: "forbidden_topics",
    type: "multi",
    options: ["催生", "婆媳", "收入数字", "买房压力", "父母矛盾"]
  },
  {
    id: "q16",
    step: 3,
    title: "她的雷点",
    field: "her_dislike",
    type: "multi",
    required: true,
    customLabel: "再补一个她的雷点",
    options: ["说她想多了", "回复敷衍", "拿她和别人比较", "讲大道理", "临时取消约定"]
  },
  {
    id: "q17",
    step: 3,
    title: "她的喜好清单",
    field: "her_like",
    type: "multi",
    required: true,
    customLabel: "她还喜欢什么？",
    options: ["热乎的饭", "奶茶", "散步", "被认真听完", "小惊喜"]
  },
  {
    id: "q18",
    step: 3,
    title: "重要日子",
    field: "anniversary",
    type: "anniversaries",
    required: true
  },
  {
    id: "q19",
    step: 3,
    title: "孩子情况",
    field: "kid",
    type: "textarea",
    placeholder: "可跳过。比如：还没有孩子，暂时不要主动聊催生。"
  },
  {
    id: "q20",
    step: 3,
    title: "她最近为什么事烦心？",
    field: "recent_worry",
    type: "textarea",
    required: true,
    placeholder: "这会作为第一天的高重要性记忆，让分身能更精准地关心她。"
  },
  {
    id: "q21",
    step: 4,
    title: "你们是怎么在一起的？",
    field: "together_story",
    type: "textarea",
    required: true
  },
  {
    id: "q22",
    step: 4,
    title: "最甜的一个瞬间",
    field: "sweetest_moment",
    type: "textarea",
    required: true
  },
  {
    id: "q23",
    step: 4,
    title: "只有你们懂的梗或暗号",
    field: "private_joke",
    type: "textarea",
    placeholder: "可跳过。"
  },
  {
    id: "q24",
    step: 4,
    title: "她为这个家做过什么，让你一直记着？",
    field: "remembered_contribution",
    type: "textarea",
    required: true
  },
  {
    id: "q25",
    step: 4,
    title: "给她的开场白",
    subtitle: "她点开链接第一眼看到的就是这段话。用你自己的话，哪怕笨一点。",
    field: "opening_letter",
    type: "textarea",
    required: true,
    minLength: 20
  }
];
