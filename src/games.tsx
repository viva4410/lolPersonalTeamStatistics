import React, { useState } from "react";
import {
  avg,
  wr,
  score,
  kda,
  groups,
  roles,
  axes,
  top,
  valid,
  at,
  defaults,
  sum,
  count,
  date,
} from "./model.mjs";
import {
  Avatar,
  Card,
  Line,
  Stats,
  Radar,
  Table,
  Advice,
  Blank,
  MatchList,
  Tabs,
  fmt,
  pct,
  signed,
  warn,
  stamp,
  link,
  clock,
} from "./ui";
export function tags(m, fun) {
  let a = m.a;
  if (a.length < 5) return ["样本不足"];
  let t = [
    ["对线战神", "发育机器", "输出核心", "团战发动机", "稳如老塔", "团队之光"][
      m.metrics.indexOf(Math.max(...m.metrics))
    ],
  ];
  if (m.pool[0].length / a.length >= 0.35) t.push("绝活哥");
  if (avg(a, (p) => p.vpm) >= 1.8) t.push("视野大师");
  if (m.score > 68 && m.wr >= 50) t.push("稳定大腿");
  if (fun && Math.sqrt(avg(a, (p) => (p.score - m.score) ** 2)) > 14)
    t.push("神经刀");
  if (a.filter((p) => p.game.early < 0 && p.win).length >= 5)
    t.push("逆风战神");
  return t;
}
export function Members(ctx) {
  let { ms, id, fun, nick, all } = ctx,
    m = ms.find((x) => x.name === id);
  if (!m)
    return (
      <>
        <div className="heading">
          <h3>全部成员　{ms.length}</h3>
          <a className="btn" href="#9/member">
            ＋ 添加成员
          </a>
        </div>
        <div className="grid">
          {top(ms, (m) => m.a.length).map((m) => (
            <a className="panel person" href={link(1, m.name)} key={m.name}>
              <div className="row">
                <Avatar size={54} id={m.icon} title={m.nick} />
                <div>
                  <h3>{m.nick}</h3>
                  <small>
                    {m.main || "未定位置"} · {m.rank || "暂无段位"}
                  </small>
                </div>
                <strong className="num">{fmt(m.score)}</strong>
              </div>
              <Stats
                items={[
                  [m.a.length < 5 ? "场次 · 样本少" : "场次", m.a.length],
                  ["胜率", pct(m.wr)],
                  ["KDA", fmt(kda(m.a), 2)],
                ]}
              />
              <div className="row">
                {tags(m, fun).map((t) => (
                  <span key={t} className="badge">
                    {t}
                  </span>
                ))}
              </div>
            </a>
          ))}
        </div>
      </>
    );
  const { a, pool } = m,
    sorted = top(a, (p) => p.score),
    recent = a.slice(0, 15).reverse();
  let f = (k, n = 1) =>
    fmt(
      valid(a, (p) => p[k]),
      n,
    );
  return (
    <>
      <a className="more" href="#1">
        ‹ 返回战队成员
      </a>
      <Card>
        <div className="row wrap">
          <Avatar id={m.icon} size={66} title={m.nick} />
          <div>
            <h2>{m.nick}</h2>
            <small>
              {m.name}　·　{m.rank || "暂无段位"}　·　{m.main || "未定位置"}
            </small>
          </div>
          {tags(m, fun).map((t) => (
            <span key={t} className="badge">
              {t}
            </span>
          ))}
          <a className="more push" href={link(9, m.name)}>
            编辑资料 ›
          </a>
        </div>
      </Card>
      {!a.length ? (
        <Blank />
      ) : (
        <>
          <Card>
            <Stats
              items={[
                ["出场", a.length + warn(a.length)],
                ["胜率", pct(m.wr)],
                ["综合评分", fmt(m.score)],
                ["个人表现", f("personal")],
                ["KDA", fmt(kda(a), 2)],
                [
                  "场均击杀 / 死亡 / 助攻",
                  [f("kills"), f("deaths"), f("assists")].join(" / "),
                ],
                ["分均补刀", f("cpm")],
                ["分均经济", f("gpm", 0)],
                ["分均伤害", f("dpm", 0)],
                ["伤害占比", pct(valid(a, (p) => p.damage))],
                ["经济占比", pct(valid(a, (p) => p.share))],
                ["参团率", pct(avg(a, (p) => p.kp))],
                ["分均视野", f("vpm", 2)],
                ["场均承伤", f("taken", 0)],
                ["场均野怪资源参与", f("obj")],
                ["英雄池", pool.length + " 位"],
              ]}
            />
          </Card>
          <div className="split">
            <Card
              title="最近表现"
              action={<small>近五局较前五局　{signed(m.diff)} 分</small>}
            >
              <Line
                data={recent.map((p) => p.score)}
                labels={recent.map((p) => date(p.game.creation).slice(5))}
                fixed
              />
              <small>单场综合评分 · 不足 10 场不计算变化</small>
            </Card>
            <Card
              title="六维能力"
              action={
                <a className="more" href="#9">
                  评分依据 ›
                </a>
              }
            >
              <Radar labels={axes} values={m.metrics} />
            </Card>
          </div>
          <div className="cols">
            <Card title="位置表现">
              <Table
                head={["位置", "场次", "胜率", "评分", "KDA"]}
                rows={m.pos.map((b) => [
                  b[0].pos,
                  b.length + warn(b.length),
                  pct(wr(b)),
                  fmt(score(b)),
                  fmt(kda(b)),
                ])}
              />
            </Card>
            <Card title="英雄熟练度" action={<small>以使用场次衡量</small>}>
              <div className="limit">
                <Table
                  head={["英雄", "场次", "胜率", "评分"]}
                  rows={pool.map((b) => [
                    <span className="row">
                      <Avatar id={b[0].champ} />
                      {b[0].hero}
                    </span>,
                    b.length + warn(b.length),
                    pct(wr(b)),
                    fmt(score(b)),
                  ])}
                />
              </div>
            </Card>
          </div>
          {["高光比赛", "低谷比赛"].map((t, i) => {
            let p = i ? sorted.at(-1) : sorted[0];
            return (
              <Card
                key={t}
                title={t + "　" + p.hero + "　" + fmt(p.score) + " 分"}
              >
                <MatchList gs={[p.game]} nick={nick} />
              </Card>
            );
          })}
          <Card title="近期出场">
            <MatchList gs={a.slice(0, 10).map((p) => p.game)} nick={nick} />
          </Card>
        </>
      )}
    </>
  );
}
function Events({ g, nick }) {
  let [filter, set] = useState(0),
    events = g.events || [],
    kills = events.filter((e) => e.type === "CHAMPION_KILL");
  let who = (id) => {
    let p = g.participants.find((p) => p.pid === id);
    return p ? (p.tracked ? nick(p.name) : p.hero) : "环境";
  };
  let clustered = kills.filter(
    (e) => kills.filter((x) => Math.abs(x.t - e.t) <= 12).length >= 3,
  );
  return (
    <Card
      title="事件时间线"
      action={
        <Tabs items={["全部", "资源", "疑似团战"]} v={filter} set={set} />
      }
    >
      <small>
        疑似团战按击杀前后各 12 秒内合计至少 3 次击杀标记，未核实交战位置。
      </small>
      <div className="limit">
        {!events.length ? (
          <Blank msg="暂无事件数据" />
        ) : (
          <Table
            head={["时间", "阵营", "事件", "助攻记录"]}
            rows={(filter === 2
              ? clustered
              : filter
                ? events.filter((e) => e.m || e.b)
                : events
            ).map((e) => [
              clock(e.t),
              e.owner ? (e.owner === g.teamId ? "我方" : "对方") : "—",
              e.v
                ? who(e.k) + " 击杀 " + who(e.v)
                : e.m
                  ? who(e.k) +
                    " 拿下 " +
                    ({
                      DRAGON: "小龙",
                      BARON_NASHOR: "大龙",
                      RIFTHERALD: "先锋",
                      HORDE: "巢虫",
                      ATAKHAN: "厄塔汗",
                    }[e.m] || e.m)
                  : e.b
                    ? "摧毁" + (e.b === "TOWER_BUILDING" ? "防御塔" : "建筑")
                    : "其他事件",
              e.a?.map(who).join("、") || "—",
            ])}
          />
        )}
      </div>
    </Card>
  );
}
function Detail(ctx) {
  const { g, nick } = ctx,
    ev = g.events,
    turn = g.turn,
    [curve, set] = useState(0);
  let t = g.frames,
    side = (team) => g.participants.filter((p) => p.team === team),
    kills = (a) => sum(a, (p) => p.kills);
  let obj = (team, k) =>
    ev?.length
      ? ev.filter((e) => e.owner === team && (e.m === k || e.b === k)).length
      : null;
  let res = (k) =>
    ev?.length ? [obj(g.teamId, k), obj(300 - g.teamId, k)].join(" / ") : "—";
  let tip =
    g.early > 0 && !g.win
      ? "前期优势未能保住，优先检查中期资源交换和回城时机。下局先统一转线口令。"
      : g.end < 0
        ? "终局经济落后。下局逆风时优先守塔清线，减少无视野接团。"
        : (g.end ? "终局经济领先。" : "终局经济持平。") +
          "下局推进前先同步兵线，保留一个撤退信号。";
  let max = top(g.us, (p) => p.dmg)[0],
    eye = top(g.us, (p) => p.vision)[0];
  return (
    <>
      <a href={g.mode === "内战" ? "#6" : "#2"} className="more">
        ‹ 返回列表
      </a>
      <Card
        title={
          <>
            <span className={g.win ? "green" : "red"}>
              {g.win ? "胜利" : "失败"}
            </span>
            　{g.mode}　{stamp(g.creation)}
          </>
        }
        action={
          <small>
            {g.source} · {g.gameId}
          </small>
        }
      >
        <Stats
          items={[
            [g.teamId === 100 ? "蓝方视角" : "红方视角", clock(g.duration)],
            ["击杀 · 我 / 敌", kills(g.us) + " / " + kills(g.them)],
            ["终局经济差", signed(g.end)],
            ["防御塔", res("TOWER_BUILDING")],
            ["小龙", res("DRAGON")],
            ["大龙", res("BARON_NASHOR")],
          ]}
        />
        <div className="row wrap">
          <span className="gold">己方好友 MVP · {nick(g.mvp.name)}</span>
          <span>输出最高 · {nick(max.name)}</span>
          <span>视野最高 · {nick(eye.name)}</span>
        </div>
      </Card>
      {[g.us, g.them].map((a, i) => (
        <Card key={i} title={(i ? "对方" : "我方") + "阵容"}>
          <Table
            head={[
              "英雄 / 玩家",
              "位置",
              "击杀 / 死亡 / 助攻",
              "参团",
              "伤害 / 占比",
              "经济 / 占比",
              "承伤 / 占比",
              "视野",
              "个人分",
              "综合分",
            ]}
            rows={a.map((p) => [
              <span className="row">
                <Avatar square id={p.champ} title={p.hero} />
                {p.tracked ? (
                  <a href={link(1, p.name)}>{nick(p.name)}</a>
                ) : (
                  p.hero
                )}
              </span>,
              p.pos,
              [p.kills, p.deaths, p.assists].join(" / "),
              pct(p.kp, 0),
              p.dmg + " · " + pct(p.damage, 0),
              p.gold + " · " + pct(p.share, 0),
              p.taken == null
                ? "—"
                : p.taken +
                  " · " +
                  (a.every((x) => x.taken != null)
                    ? pct((p.taken * 100) / sum(a, (x) => x.taken), 0)
                    : "—"),
              p.vision,
              fmt(p.personal),
              <b className={g.mvp === p ? "gold" : "cyan"}>{fmt(p.score)}</b>,
            ])}
          />
        </Card>
      ))}
      <Card
        title="经济走势"
        action={<Tabs items={["经济差", "我方", "对方"]} v={curve} set={set} />}
      >
        {t.length ? (
          <Line
            data={t.map((f) =>
              curve
                ? sum(curve === 1 ? g.us : g.them, (p) => f.g[p.pid - 1])
                : f.diff,
            )}
            labels={t.map((f) => clock(f.t))}
          />
        ) : (
          <Blank msg="缺少逐分钟经济记录" />
        )}
        <Stats
          items={[
            ["前期 · 15 分钟", signed(g.early)],
            ["中期 · 25 分钟", signed(at(g, 25))],
            ["后期 · 35 分钟", signed(at(g, 35))],
            ["终局", signed(g.end)],
          ]}
        />
      </Card>
      <Card title="赛后复盘" action={<small>统计与规则推断</small>}>
        <p>
          {turn
            ? "最大经济差变化出现在 " +
              clock(turn.from) +
              " 至 " +
              clock(turn.t) +
              "，变化 " +
              signed(turn.change) +
              " 金。"
            : "缺少连续经济快照，无法定位转折点。"}
          {tip}
        </p>
        <p>
          我方{kills(g.us) >= kills(g.them) ? "击杀数不落后" : "击杀数落后"}
          ，伤害最高的 {nick(max.name)} 贡献了 {pct(max.damage)}{" "}
          的输出。统计只能提示复盘方向，无法确定操作或输赢因果。
        </p>
        {g.friends.map((p) => {
          let order = top(
            axes
              .map((s, i) => ({ s, v: p.metrics[i] }))
              .filter((x) => x.v != null),
            (x) => x.v,
          );
          return (
            <p key={p.pid}>
              <b>{nick(p.name)}</b>　{order[0].s}最突出（{fmt(order[0].v)}
              ），可优先复盘{order.at(-1).s}（{fmt(order.at(-1).v)}）。
            </p>
          );
        })}
      </Card>
      <Events g={g} nick={nick} />
      <Advice gs={[g]} ctx={ctx} extra={tip} />
    </>
  );
}
export function Records(ctx) {
  let { gs, games, id, nick, ms } = ctx,
    [v, set] = useState(0),
    [q, search] = useState(""),
    [page, go] = useState(0);
  if (id) {
    let g = games.find((g) => g.gameId === id);
    return g ? <Detail {...ctx} g={g} /> : <Blank msg="未找到这场比赛" />;
  }
  let a = gs.filter(
    (g) =>
      (!v || g.win === (v === 1)) &&
      [
        g.gameId,
        date(g.creation),
        g.mode,
        ...g.us.flatMap((p) => [nick(p.name), p.hero]),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <Card
      title={"战绩列表 · " + a.length + " 场"}
      action={
        <Tabs
          items={["全部", "胜利", "失败"]}
          v={v}
          set={(i) => {
            set(i);
            go(0);
          }}
        />
      }
    >
      <input
        placeholder="搜索成员、英雄、日期或比赛 ID"
        className="wide"
        value={q}
        onChange={(e) => {
          search(e.target.value);
          go(0);
        }}
      />
      <MatchList gs={a.slice(page * 12, page * 12 + 12)} nick={nick} />
      <div className="row center">
        <button disabled={!page} onClick={() => go(page - 1)}>
          上一页
        </button>
        {page + 1} / {Math.max(1, Math.ceil(a.length / 12))}
        <button
          disabled={(page + 1) * 12 >= a.length}
          onClick={() => go(page + 1)}
        >
          下一页
        </button>
      </div>
    </Card>
  );
}
export function Analysis(ctx) {
  let { gs, ms, nick } = ctx,
    a = gs.filter((g) => g.early > 0),
    b = gs.filter((g) => g.early < 0),
    thrown = a.filter((g) => !g.win);
  return (
    <>
      <Card
        title="优势转化"
        action={<small>15 分钟经济差 · 不含持平与缺失</small>}
      >
        <Stats
          items={[
            ["经济领先", a.length + " 场"],
            ["领先胜率", pct(wr(a))],
            ["被翻盘", thrown.length + " 场"],
            ["经济落后", b.length + " 场"],
            ["落后胜率", pct(wr(b))],
            ["逆风取胜", count(b) + " 场"],
          ]}
        />
      </Card>
      <Advice gs={gs} ctx={ctx} />
      <Card
        title="成员贡献对比"
        action={
          <a href="#9" className="more">
            评分规则 ›
          </a>
        }
      >
        <Table
          head={[
            "成员",
            "场次",
            "综合分",
            "个人分",
            "近五局变化",
            "KDA",
            "经济占比",
            "伤害占比",
            "参团率",
            "分均视野",
          ]}
          rows={top(
            ms.filter((m) => m.a.length),
            (m) => m.score,
          ).map((m) => [
            <a href={link(1, m.name)}>{m.nick}</a>,
            m.a.length + warn(m.a.length),
            fmt(m.score),
            fmt(avg(m.a, (p) => p.personal)),
            signed(m.diff),
            fmt(kda(m.a)),
            ...["share", "damage", "kp"].map((k) => pct(avg(m.a, (p) => p[k]))),
            fmt(
              avg(m.a, (p) => p.vpm),
              2,
            ),
          ])}
        />
        <small>
          变化以最近五局综合分均值减去此前五局均值。辅助主要参考视野和参团。
        </small>
      </Card>
      <Card title="领先后落败的比赛">
        <MatchList gs={thrown} nick={nick} />
      </Card>
    </>
  );
}
