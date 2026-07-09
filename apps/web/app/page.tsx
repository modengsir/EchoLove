import { ButtonLink } from "../components/ui/button";

const painPoints = [
  {
    title: "她不是不懂你忙",
    body: "她只是怕自己又一次把委屈咽下去，等到凌晨也只等来一句“刚忙完”。"
  },
  {
    title: "你不是不想陪她",
    body: "你只是常常在最需要解释爱的时刻，被会议、上线和深夜故障拽走。"
  }
];

const steps = [
  ["他来写", "25题录入性格、口头禅、哄人方式和拼搏初心。"],
  ["你来校准", "每次回复都可以点赞或纠偏，让分身越来越像他。"],
  ["爱不断线", "忙碌时也能传递想念、日记、回忆和真实承诺。"]
];

const features = [
  ["7层人格引擎", "把身份、语气、事实、记忆、情绪策略和安全边界分层组装。"],
  ["拼搏日记", "丈夫每天30秒记录工作，系统翻译成她听得懂的生活语言。"],
  ["回忆库", "把纪念日、甜蜜瞬间和只有你们懂的暗号喂给分身。"],
  ["承诺红线", "只引用他真实写下的承诺，绝不替真人乱画饼。"]
];

const trusts = ["悄悄话只属于你们", "分身不撒谎", "它是礼物，不是替代"];

export default function HomePage() {
  return (
    <main className="bg-cream text-coffee">
      <section
        className="relative min-h-[88svh] overflow-hidden bg-cover bg-center"
        style={{ backgroundImage: "url('/hero-echolove.png')" }}
      >
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(42,28,24,0.78),rgba(78,52,46,0.42),rgba(255,248,243,0.10))]" />
        <div className="relative mx-auto flex min-h-[88svh] max-w-6xl flex-col justify-center px-6 py-20 text-white">
          <p className="mb-5 max-w-max rounded-full bg-white/14 px-4 py-2 text-sm font-semibold backdrop-blur">
            EchoLove 回声爱人
          </p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight md:text-6xl">
            你埋头奔赴AI山海，我替你守护烟火与偏爱
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-[#FFF4ED]">
            他没空说的爱，我替他说给你听。为长期加班的 AI 从业者、程序员和创业者家庭打造的开源 AI 情感分身。
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/register?role=husband" className="bg-coral text-white">
              💌 为她做一个分身
            </ButtonLink>
            <ButtonLink href="/login" variant="secondary" className="bg-white/92">
              已有账号登录
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-5 px-6 py-16 md:grid-cols-2">
        {painPoints.map((item) => (
          <article key={item.title} className="rounded-2xl bg-white p-7 shadow-soft">
            <h2 className="text-2xl font-bold">{item.title}</h2>
            <p className="mt-4 leading-8 text-[#6D4C41]">{item.body}</p>
          </article>
        ))}
      </section>

      <section className="bg-white/68 py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-coral">三步完成</p>
            <h2 className="mt-3 text-3xl font-bold">他亲手做的礼物，由你慢慢校准</h2>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map(([title, body], index) => (
              <article key={title} className="rounded-2xl border border-[#F4D9CE] bg-cream p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#3F6B63] text-sm font-bold text-white">
                  {index + 1}
                </span>
                <h3 className="mt-5 text-xl font-bold">{title}</h3>
                <p className="mt-3 leading-7 text-[#6D4C41]">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-5 md:grid-cols-4">
          {features.map(([title, body]) => (
            <article key={title} className="rounded-2xl bg-white p-6 shadow-soft">
              <h3 className="text-lg font-bold">{title}</h3>
              <p className="mt-3 text-sm leading-7 text-[#6D4C41]">{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-[#F1D6CA] bg-[#2F4F48] py-14 text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#FFD2C3]">三条底线</p>
            <h2 className="mt-3 text-3xl font-bold">忙碌不该被误读，爱也不该被伪装</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {trusts.map((item) => (
              <div key={item} className="rounded-2xl border border-white/18 bg-white/10 px-5 py-4 text-sm font-semibold">
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-6 py-16 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold text-coral">AGPL-3.0 开源，自托管优先</p>
          <h2 className="mt-3 max-w-2xl text-3xl font-bold">把数据留在你们自己的服务器里，把表达交还给真实的关系。</h2>
        </div>
        <ButtonLink href="/register?role=husband">开始创建</ButtonLink>
      </section>
    </main>
  );
}
