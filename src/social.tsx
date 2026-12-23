import React, { useMemo, useState } from "react";
import {
  avg,
  sum,
  valid,
  wr,
  count,
  score,
  kda,
  top,
  pairs,
  pair,
  combos,
  groups,
  roles,
  styles,
  lineup,
  champs,
} from "./model.mjs";
import {
  Avatar,
  Stats,
  Table,
  Card,
  Blank,
  Tabs,
  fmt,
  pct,
  signed,
  warn,
  cn,
  link,
  MatchList,
} from "./ui";
const shift = (v) => (v == null ? "—" : (v > 0 ? "+" : "") + fmt(v));
export function Bonds(ctx) {
  const { ms, gs, nick, fun } = ctx,
    [mode, set] = useState(0),
    [sel, choose] = useState([0, 1]),
    [n, size] = useState(2),
    [r, setR] = useState(0);
  if (ms.length < 2) return <Blank msg="请先添加至少两位成员" />;
  const role = [null, ["中单", "打野"], ["ADC", "辅助"], ["上单", "打野"]][r];
  let list = pairs(ms, role),
    x = pair(ms[sel[0]], ms[sel[1]], role);
  const point = (m) => [
    330 + 219 * Math.sin((2 * Math.PI * ms.indexOf(m)) / ms.length),
    183 - 151 * Math.cos((2 * Math.PI * ms.indexOf(m)) / ms.length),
  ];
  const select = (a, b) => choose([ms.indexOf(a), ms.indexOf(b)]);
  const rank = (l) =>
    l.slice(0, 5).map((z) => (
      <button
        className="rankrow"
        key={JSON.stringify([z.a.name, z.b.name])}
        onClick={() => {
          select(z.a, z.b);
          document
            .querySelector("#duo")
            ?.scrollIntoView({ behavior: "smooth" });
        }}
      >
        <span>
          {z.a.nick} × {z.b.nick}
        </span>
        <small>
          {z.n} 场{warn(z.n)}
        </small>
        <b>{pct(z.rate)}</b>
      </button>
    ));
  return (
    <>
      <Card
        title="好友胜率关系"
        action={<Tabs items={["热力图", "关系网络"]} v={mode} set={set} />}
      >
        <Tabs
          items={["全部位置", "中野联动", "下路组合", "上野组合"]}
          v={r}
          set={setR}
        />
        <p>
          点击格子或连线查看组合。绿色 ≥ 50%，红色 &lt;
          50%，颜色越深偏离越大。少于 5 场谨慎解读。
        </p>
        {mode ? (
          <svg viewBox="0 0 660 370" className="net">
            {list.map((z, i) => (
              <line
                key={i}
                x1={point(z.a)[0]}
                y1={point(z.a)[1]}
                x2={point(z.b)[0]}
                y2={point(z.b)[1]}
                stroke={z.rate >= 50 ? "#36dbba" : "#fb6982"}
                strokeOpacity={0.45}
                strokeWidth={Math.min(10, 3 + z.n / 10)}
                onClick={() => select(z.a, z.b)}
              >
                <title>
                  {z.a.nick} × {z.b.nick} {pct(z.rate)} / {z.n} 场
                </title>
              </line>
            ))}
            {ms.map((m, i) => (
              <g
                key={m.name}
                transform={"translate(" + point(m).join(" ") + ")"}
              >
                <rect
                  width="102"
                  height="32"
                  rx="15"
                  x="-51"
                  y="-16"
                  fill={sel.includes(i) ? "#236489" : "#23334f"}
                />
                <text y="5" textAnchor="middle" fill="white">
                  {m.nick.slice(0, 7)}
                </text>
              </g>
            ))}
          </svg>
        ) : (
          <div className="scroll">
            <table className="heat">
              <thead>
                <tr>
                  <th>胜率 / 场次</th>
                  {ms.map((m) => (
                    <th key={m.name}>{m.nick.slice(0, 6)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ms.map((m, i) => (
                  <tr key={m.name}>
                    <td>{m.nick}</td>
                    {ms.map((b, j) => {
                      let z = list.find(
                        (z) =>
                          (z.a === m && z.b === b) || (z.b === m && z.a === b),
                      );
                      return (
                        <td key={j}>
                          {i === j ? (
                            <Avatar id={m.icon} title={m.nick} />
                          ) : (
                            <button
                              className={
                                sel.includes(i) && sel.includes(j)
                                  ? "selected"
                                  : ""
                              }
                              style={{
                                background: z
                                  ? "rgba(" +
                                    (z.rate >= 50
                                      ? "16,193,157,"
                                      : "242,80,119,") +
                                    (0.17 + Math.abs(z.rate - 50) / 94) +
                                    ")"
                                  : "",
                              }}
                              onClick={() => choose([i, j])}
                            >
                              {pct(z?.rate, 0)}
                              <small>{z?.n || 0} 场</small>
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <div id="duo">
        <Card
          title={x.a.nick + " × " + x.b.nick}
          action={
            <div className="row">
              {sel.map((v, i) => (
                <select
                  key={i}
                  value={v}
                  onChange={(e) =>
                    choose(sel.map((s, j) => (i === j ? +e.target.value : s)))
                  }
                >
                  {ms.map((m, j) => (
                    <option value={j} key={j} disabled={sel[1 - i] === j}>
                      {m.nick}
                    </option>
                  ))}
                </select>
              ))}
            </div>
          }
        >
          <Stats
            items={[
              ["共同对局", x.n + " 场" + warn(x.n)],
              ["胜率", pct(x.rate)],
              ["分开基准", pct(x.base)],
              ["提升 · 百分点", shift(x.lift)],
              ["默契指数", fmt(x.index)],
            ]}
          />
          <Table
            head={[
              "成员",
              "一起评分",
              "分开评分",
              "变化",
              "分开胜率",
              "分开对局",
            ]}
            rows={[x.a, x.b].map((m, i) => {
              let a = score(i ? x.other : x.together),
                b = score(x.apart[i]);
              return [
                m.nick,
                fmt(a),
                fmt(b),
                shift(a == null || b == null ? null : a - b),
                pct(wr(x.apart[i])),
                x.apart[i].length + warn(x.apart[i].length),
              ];
            })}
          />
          {x.apart.some((a) => a.length < 5) && (
            <p className="gold">
              至少一方的分开对局不足 5 场，提升幅度参考价值有限。
            </p>
          )}
          <p>
            {!x.n
              ? "该位置组合还没有同队记录。"
              : fun
                ? x.rate >= 55
                  ? "一个敢开，一个敢跟。"
                  : "下把先对齐进场暗号。"
                : x.lift == null
                  ? "缺少独立对照，不能判定提升。"
                  : "组合胜率相对基准" +
                    shift(x.lift) +
                    " 个百分点，仅反映相关性。"}
          </p>
          <details>
            <summary>默契指数与基准规则</summary>
            <p>
              基准取双方没有对方在场时各自胜率的均值，不限位置。指数 = 50
              +（组合胜率 − 50 + 0.4 × 提升百分点 × 对照系数）× 场次 /（场次 +
              8），限制在 0～100。对照系数取较小分开样本数除以 8，最高
              1。无基准时不加提升项。连线越粗代表同场越多。
            </p>
          </details>
        </Card>
      </div>
      <div className="cols">
        <Card title="最佳搭档 · 按指数">{rank(list)}</Card>
        <Card title="仍需磨合 · 指数由低到高">
          {rank(list.slice().reverse())}
        </Card>
      </div>
      <Card
        title="多人组队表现"
        action={<Tabs items={["三人", "四人", "五人"]} v={n} set={size} />}
      >
        <small>按平滑胜率（胜场 + 4）/（场次 + 8）排序，展示实际胜率。</small>
        <div className="limit">
          <Table
            head={["组合", "共同出场", "胜场", "胜率"]}
            rows={combos(gs, n + 3).map((q) => [
              q.names.map(nick).join(" × "),
              q.games.length + warn(q.games.length),
              count(q.games),
              pct(wr(q.games)),
            ])}
          />
        </div>
      </Card>
    </>
  );
}
export function Plans(ctx) {
  let { ms } = ctx,
    [online, choose] = useState(
      ms.filter((m) => m.a.length >= 5).map((m) => m.name),
    ),
    [locks, update] = useState<any>({}),
    [style, set] = useState(0);
  let present = ms.filter((m) => online.includes(m.name));
  let plan = useMemo(
    () => lineup(present, locks, style),
    [online, locks, style, ctx.data],
  );
  function lock(m, k, v) {
    update({ ...locks, [m.name]: { ...locks[m.name], [k]: v } });
  }
  return (
    <>
      <Card
        title={"今晚在线　" + online.length + " / " + ms.length}
        action={
          <div className="row">
            <button onClick={() => choose(ms.map((m) => m.name))}>全选</button>
            <button
              onClick={() => {
                choose([]);
                update({});
              }}
            >
              清空
            </button>
          </div>
        }
      >
        <div className="row wrap">
          {ms.map((m) => (
            <button
              className={online.includes(m.name) ? "selected" : ""}
              key={m.name}
              onClick={() =>
                choose(
                  online.includes(m.name)
                    ? online.filter((n) => n !== m.name)
                    : [...online, m.name],
                )
              }
            >
              <Avatar id={m.icon} title={m.nick} size={28} />
              {m.nick}
            </button>
          ))}
        </div>
        <details>
          <summary>锁定成员位置或英雄 · 更改后自动重算</summary>
          {present.map((m) => (
            <div className="row wrap lock" key={m.name}>
              <b>{m.nick}</b>
              <select
                aria-label={m.nick + "位置"}
                value={locks[m.name]?.role || ""}
                onChange={(e) => lock(m, "role", e.target.value)}
              >
                <option value="">自动分路</option>
                {roles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
              <select
                aria-label={m.nick + "英雄"}
                value={locks[m.name]?.champ || ""}
                onChange={(e) => lock(m, "champ", e.target.value)}
              >
                <option value="">自动选英雄</option>
                {[
                  ...new Set([
                    ...m.pool.map((a) => String(a[0].champ)),
                    ...Object.keys(champs),
                  ]),
                ].map((id) => (
                  <option key={id} value={id}>
                    {cn(id)}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <button onClick={() => update({})}>解除所有锁定</button>
        </details>
      </Card>
      <Tabs v={style} set={set} items={styles} />
      {plan ? (
        <>
          <div className="picks">
            {plan.items.map((x) => (
              <div className="panel pick" key={x.role}>
                <small>{x.role}</small>
                <Avatar size={84} id={x.id} />
                <h3>{x.m.nick}</h3>
                <b className="cyan">{cn(x.id)}</b>
                <small>
                  {x.n
                    ? x.n + " 场 · " + pct(wr(x.h)) + warn(x.n)
                    : "该位置无英雄样本"}
                </small>
                <p>
                  备选
                  <br />
                  {x.choices
                    .filter((id) => !plan.items.some((y) => y.id === id))
                    .slice(0, 2)
                    .map(cn)
                    .join(" / ") || "暂无"}
                </p>
                <button
                  className={locks[x.m.name]?.role ? "selected" : ""}
                  onClick={() =>
                    lock(x.m, "role", locks[x.m.name]?.role ? "" : x.role)
                  }
                >
                  {locks[x.m.name]?.role ? "解除位置" : "锁定位置"}
                </button>
              </div>
            ))}
          </div>
          <Card title="阵容评估" action={<small>模型估计 · 非胜率预测</small>}>
            <p className="green">优势　{plan.good.join("、")}</p>
            <p className="gold">
              留意　
              {plan.bad.length
                ? plan.bad.join("、") + "可能不足"
                : "配置较全，留意兵线同步和进场顺序"}
            </p>
            <p>
              打法　
              {plan.good.includes("开团")
                ? "由 " +
                  plan.items.find((x) => x.t.engage).m.nick +
                  " 寻找先手机会，队友保留一轮控制接力。"
                : "优先反打，用视野差争取人数优势。"}
              {plan.good.includes("后期输出")
                ? "中期给核心留安全发育线，资源团先保护后排。"
                : "前两轮资源抱团争夺，避免被拖入后期。"}
            </p>
          </Card>
        </>
      ) : (
        <Blank
          msg={
            online.length < 5
              ? "至少选择 5 位在线好友"
              : "未找到符合条件的方案，请检查重复位置、英雄或减少锁定"
          }
        />
      )}
      <Card title="推荐规则">
        <p>
          按位置均分 35%、近八场均分 20%、平滑胜率 25%
          与经验、首选位置加分，叠加英雄样本、胜率、队友默契和阵容覆盖。每个位置按候选人保留四个英雄，每轮保留
          300
          个组合。最佳默契放大搭档加成，运营重视保护与生存，娱乐鼓励尝新和开团，绝活偏好
          1～4
          场的高分英雄。英雄属性为手工及职业标签估计，未包含版本克制。备选可能没有历史样本。
        </p>
      </Card>
    </>
  );
}
function loss(a) {
  let n = 0,
    best = 0;
  for (let p of a) {
    n = p.win ? 0 : n + 1;
    best = Math.max(best, n);
  }
  return best;
}
export const boards: any[] = [
  ["战队真大腿", "综合表现", "场均综合评分", (m) => m.score],
  [
    "躺赢之王",
    "低分胜场",
    "取胜且个人分低于当局己方均值的次数",
    (m) =>
      m.a.filter((p) => p.win && p.personal < avg(p.game.us, (x) => x.personal))
        .length,
  ],
  [
    "峡谷提款机",
    "场均死亡",
    "死亡总数 / 出场数",
    (m) => avg(m.a, (p) => p.deaths),
  ],
  [
    "补刀机器",
    "分均补刀",
    "有数据的各局每分钟补刀均值",
    (m) => valid(m.a, (p) => p.cpm),
  ],
  [
    "团战永动机",
    "参团率",
    "每局（击杀 + 助攻）/ 本队击杀，取平均百分比",
    (m) => avg(m.a, (p) => p.kp),
  ],
  [
    "视野之神",
    "分均视野",
    "分均视野得分的场均值",
    (m) => avg(m.a, (p) => p.vpm),
  ],
  [
    "经济黑洞",
    "经济伤害差",
    "非辅助局经济占比减伤害占比的平均百分点，前排需结合职责解读",
    (m) =>
      avg(
        m.a.filter((p) => p.pos !== "辅助"),
        (p) => p.share - p.damage,
      ),
  ],
  [
    "逆风翻盘王",
    "翻盘次数",
    "15 分钟经济落后但获胜的场数，缺失不计",
    (m) => m.a.filter((p) => p.game.early < 0 && p.win).length,
  ],
  ["连跪受害者", "最长连败", "连续输掉的个人出场局数最大值", (m) => loss(m.a)],
  [
    "尽力局局长",
    "败方最佳",
    "落败且为本队好友 MVP 的次数",
    (m) => m.a.filter((p) => !p.win && p.game.mvp === p).length,
  ],
  ["绝活哥", "招牌英雄", "使用最多的单一英雄的场次", (m) => m.pool[0]?.length],
  [
    "最佳打工人",
    "场均助攻",
    "总助攻 / 出场次数",
    (m) => avg(m.a, (p) => p.assists),
  ],
];
export const medals: any[] = [
  ["一夫当关", "单局承伤 4 万", (p) => p.taken >= 40000],
  [
    "经济奇迹",
    "经济占比低于 20% 且伤害占比超过 30%",
    (p) => p.share < 20 && p.damage > 30,
  ],
  ["虽败犹荣", "败方好友 MVP", (p) => !p.win && p.game.mvp === p],
  ["五杀时刻", "有五杀字段且次数 ≥ 1", (p) => p.pentas > 0],
  ["不死战神", "零死亡取胜", (p) => !p.deaths && p.win],
  [
    "有福同享，有难你扛",
    "辅助取胜且助攻 ≥ 20",
    (p) => p.pos === "辅助" && p.win && p.assists >= 20,
  ],
  ["全村最后的希望", "单局伤害占比 ≥ 40%", (p) => p.damage >= 40],
  [
    "今天也是尽力的一天",
    "个人分 ≥ 75 但失败",
    (p) => p.personal >= 75 && !p.win,
  ],
];
export function Honors({ ms, fun }) {
  const [v, set] = useState(0),
    b = boards[v],
    a = ms.filter((m) => m.a.length);
  return (
    <>
      <Card
        title={fun ? "趣味排行榜" : "专业排行榜"}
        action={<small>顶部可切换模式</small>}
      >
        <div className="row wrap">
          {boards.map((q, i) => (
            <button
              key={i}
              className={i === v ? "selected" : ""}
              onClick={() => set(i)}
            >
              {q[fun ? 0 : 1]}榜
            </button>
          ))}
        </div>
        <p>
          {b[2]}，按数值从高到低排序。
          {fun &&
            [
              "今晚把麦交给他。",
              "队友的肩膀很可靠。",
              "下一把试试少走两趟泉水。",
              "兵线的每一分钱都安排好了。",
              "哪里有团，哪里就有你。",
              "河道的灯由你点亮。",
              "下一件装备就是质变。",
              "基地还在就能打。",
              "先喝口水，重置手感。",
              "下一把轮到队友接力。",
              "英雄选择只要一秒。",
              "好队友从不抢镜。",
            ][v]}
        </p>
        <Table
          head={["排名", "成员", "出场", "胜率", b[1]]}
          rows={top(
            a.filter((m) => b[3](m) != null),
            b[3],
          ).map((m, i) => [
            i + 1,
            <a href={link(1, m.name)} className="row">
              <Avatar id={m.icon} />
              {m.nick}
            </a>,
            m.a.length + warn(m.a.length),
            pct(m.wr),
            <b className={i === 0 ? "gold" : "cyan"}>
              {fmt(b[3](m), 2)}
              {v === 10 ? " · " + cn(m.icon) : ""}
            </b>,
          ])}
        />
      </Card>
      <h3>成就徽章</h3>
      <div className="grid">
        {medals.map(([t, rule, f]) => (
          <Card title={<span className="gold">✧　{t}</span>} key={t}>
            <small>{rule}</small>
            <p>
              {a
                .filter((m) => m.a.some(f))
                .map((m) => m.nick)
                .join("、") || "暂无符合记录"}
            </p>
          </Card>
        ))}
      </div>
    </>
  );
}
