import React, { useState } from "react";
import {
  avg,
  wr,
  score,
  count,
  sum,
  top,
  groups,
  roles,
  axes,
  start,
  date,
  day,
  roster,
  combos,
  story,
  defaults,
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
  link,
  Advice,
  MatchList,
} from "./ui";
function download(href, name) {
  let a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
}
export function Settings(ctx) {
  let { data, space, setSpace, ms, id, change, msg, games } = ctx,
    [file, read] = useState(""),
    [busy, setBusy] = useState(false),
    [m, setM] = useState(
      ms.find((m) => m.name === id) || { name: "", nick: "", pref: "" },
    );
  let [w, weights] = useState(data.config.weights || defaults);
  const edit = ms.some((x) => x.name === m.name);
  async function send(a) {
    setBusy(true);
    try {
      if (await change(a)) read("");
    } finally {
      setBusy(false);
    }
  }
  function backup() {
    let url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify({
            space,
            matches: data.matches,
            members: data.members,
          }),
        ],
        { type: "application/json" },
      ),
    );
    download(url, "战队数据-" + space + ".json");
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <>
      <Card
        title="数据管理"
        action={
          <Tabs
            items={["私人数据", "模拟数据"]}
            v={space === "real" ? 0 : 1}
            set={(v) => setSpace(v ? "demo" : "real")}
          />
        }
      >
        <p>
          {games.length} 场记录，{ms.length} 位成员。
          {space === "real"
            ? "仓库源为 viva4410/lolCountingPage 的 data.js 与公开增量，按比赛 ID 跳过重复。"
            : "这里是独立演示数据，不计入私人战绩。"}
        </p>
        {space === "real" &&
          games.some((g) => g.source === "lolCountingPage") && (
            <p className="gold">
              首批数据由仓库 87 场、12 月 18 日历史增量 6 场和 12 月 20 日增量 9
              场拼接。当前统计只使用已入库的比赛。
            </p>
          )}
        <div className="row wrap">
          {space === "real" && (
            <button
              disabled={busy}
              className="primary"
              onClick={() => send({ action: "repo" })}
            >
              {busy ? "处理中…" : "从 GitHub 同步"}
            </button>
          )}
          <button onClick={backup}>导出 JSON 备份</button>
        </div>
        <p>
          导入本地 JSON 或原仓库 data.js，整批校验通过后写入。ROFL
          暂需先转换成对局 JSON。
        </p>
        <div className="row wrap">
          <input
            type="file"
            accept=".json,.js"
            onChange={async (e) => {
              let f = e.target.files?.[0];
              if (!f) return;
              read("");
              if (f.size > 18000000) return msg("请将文件分割至 18 MB 以下");
              read(await f.text());
            }}
          />
          <button
            disabled={!file || busy}
            onClick={() => send({ action: "import", text: file })}
          >
            确认导入
          </button>
        </div>
        <details>
          <summary>管理已导入比赛</summary>
          <div className="limit">
            <Table
              head={["比赛 ID", "日期", "来源", "操作"]}
              rows={games.map((g) => [
                <a href={link(2, g.gameId)}>{g.gameId}</a>,
                date(g.creation),
                g.source,
                <button
                  onClick={() =>
                    confirm(
                      "从当前空间删除比赛 " + g.gameId + "？此操作无法撤销。",
                    ) && change({ action: "remove", id: g.gameId })
                  }
                >
                  删除
                </button>,
              ])}
            />
          </div>
        </details>
      </Card>
      <Card title="成员管理">
        <div className="row wrap">
          {ms.map((p) => (
            <button key={p.name} onClick={() => setM(p)}>
              {p.nick}
            </button>
          ))}
          <button onClick={() => setM({ name: "", nick: "", pref: "" })}>
            ＋ 新成员
          </button>
        </div>
        <p>游戏 ID 作为匹配键，已有账号可修改昵称和首选位置。</p>
        <div className="row wrap">
          <input
            placeholder="游戏 ID#编号"
            value={m.name}
            onChange={(e) => setM({ ...m, name: e.target.value })}
          />
          <input
            placeholder="好友昵称"
            value={m.nick}
            onChange={(e) => setM({ ...m, nick: e.target.value })}
          />
          <select
            value={m.pref || ""}
            onChange={(e) => setM({ ...m, pref: e.target.value })}
          >
            <option value="">自动推断</option>
            {roles.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <button
            onClick={() =>
              change({
                action: "member",
                name: m.name,
                nick: m.nick,
                pref: m.pref,
              })
            }
          >
            {edit ? "保存资料" : "添加好友"}
          </button>
        </div>
      </Card>
      <Card title="战队设置与百分制评分">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            change({
              ...Object.fromEntries(new FormData(e.currentTarget)),
              action: "config",
              weights: w,
            });
          }}
        >
          <div className="row wrap">
            战队名称
            <input
              required
              maxLength={30}
              name="title"
              defaultValue={ctx.title}
            />
            赛季开始
            <input
              type="date"
              required
              name="season"
              defaultValue={data.config.season || "2026-01-01"}
            />
          </div>
          <p>
            位置权重以百分数填写，每行合计
            100。缺失维度剔除后重新分配权重。辅助不计算发育分。若所有有效权重均为零，则取中性
            50 分。
          </p>
          <Table
            head={["位置", ...axes, "合计"]}
            rows={roles.map((r, i) => [
              r,
              ...w[i].map((v, j) => (
                <input
                  aria-label={r + axes[j]}
                  type="number"
                  min="0"
                  max="100"
                  value={v}
                  disabled={i === 4 && j === 1}
                  style={{ width: 66 }}
                  onChange={(e) => {
                    let a = structuredClone(w);
                    a[i][j] = +e.target.value;
                    weights(a);
                  }}
                />
              )),
              sum(w[i]),
            ])}
          />
          <div className="row">
            <button className="primary">保存设置</button>
            <button type="button" onClick={() => weights(defaults)}>
              恢复默认权重
            </button>
          </div>
        </form>
        <details open>
          <summary>计算依据 · 估计值与统计口径</summary>
          <p>
            个人分为六维加权均值，各维截断到 0～100。综合分 = 个人分 ×（1 −
            结果权重）+ 胜方加分。组排和单双排胜负占 8%，匹配 4%，内战
            6%，胜方获得对应满分，负方获得 0。MVP
            为我方好友综合分最高者。位置雷达为各位置综合均分。
          </p>
          <p>
            按上、野、中、下、辅顺序。对线 = 65 + 15 分钟对位经济差 / 48。发育 =
            70 × 分均经济 / [420,400,425,450]。输出 = 分均伤害 /
            [710,650,820,865,370] × 69，坦克乘 79 替代 69。团战 = 参团百分数 ×
            1.12。生存 = 100 − 分均死亡 × 170。
          </p>
          <p>
            视野分为分均视野 × 85 / [1.1,1.5,1.1,1.1,2.9]，最多 100。贡献 = 65%
            视野分 + 35%
            己方史诗野怪参与百分数，无目标记录只用视野。以事件击杀和助攻计参与。KDA
            用总击杀加助攻除以总死亡（最小分母 1）。少于 5
            场标记样本少。画像首个标签取最高维度，其余按频率、胜率和表现触发。
          </p>
          <p>
            未提供的统计显示 — 。模拟空间独立。AI 服务
            {data.ai
              ? "已配置，点击生成时发送汇总统计"
              : "未启用，当前使用本地规则"}
            。本工具与 Riot Games 无隶属或背书关系。
          </p>
        </details>
      </Card>
    </>
  );
}
function assign(list) {
  let best: any = [],
    value = -Infinity;
  function walk(left, out = [], v = 0) {
    if (!left.length) {
      if (v > value) {
        value = v;
        best = out;
      }
      return;
    }
    left.forEach((m) => {
      let r = roles[out.length],
        a = m.a.filter((p) => p.pos === r);
      walk(
        left.filter((x) => x !== m),
        [...out, m],
        v +
          (m.main === r ? 40 : 0) +
          Math.min(a.length, 20) +
          (score(a) || 0) / 3,
      );
    });
  }
  walk(list);
  return { best, value };
}
export function Battle(ctx) {
  let { ms, games, nick } = ctx,
    [online, choose] = useState(ms.slice(0, 10)),
    [v, set] = useState(1),
    [draft, pick] = useState([]),
    [sides, show] = useState<any>(null);
  const history = games.filter((g) => g.mode === "内战"),
    power = (m) => m.score ?? 50;
  function split() {
    let a = online.slice();
    if (v === 3)
      return show([
        draft.filter((_, i) => i % 2 === 0),
        draft.filter((_, i) => i % 2 === 1),
      ]);
    if (v === 0) {
      for (let i = 9; i > 0; i--) {
        let j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return show([assign(a.slice(0, 5)).best, assign(a.slice(5)).best]);
    }
    let best = -Infinity,
      result;
    for (let n = 1; n < 1024; n += 2) {
      let blue = a.filter((_, i) => (n >> i) & 1);
      if (blue.length !== 5) continue;
      let red = a.filter((m) => !blue.includes(m)),
        b = assign(blue),
        r = assign(red);
      let z =
        (b.value + r.value) * (v === 1 ? 0.001 : 1) -
        Math.abs(sum(blue, power) - sum(red, power));
      if (z > best) {
        best = z;
        result = [b.best, r.best];
      }
    }
    show(result);
  }
  function ranking(m) {
    let a = history
      .map((g) => g.participants.find((p) => p.name === m.name))
      .filter(Boolean);
    let rivals = groups(
      a.flatMap((p) => p.game.participants.filter((x) => x.team !== p.team)),
      (x) => x.name,
    );
    let rival = top(rivals, count)[0];
    return {
      m,
      n: a.length,
      w: count(a),
      points: 1000 + 16 * (2 * count(a) - a.length),
      r: rival
        ? nick(rival[0].name) + " · 负 " + count(rival) + " / " + rival.length
        : "—",
    };
  }
  return (
    <>
      <Card title={"5V5 内战　" + online.length + " / 10"}>
        <div className="row wrap">
          {ms.map((m) => (
            <button
              key={m.name}
              className={
                online.some((x) => x.name === m.name) ? "selected" : ""
              }
              onClick={() => {
                choose(
                  online.some((x) => x.name === m.name)
                    ? online.filter((x) => x.name !== m.name)
                    : [...online, m],
                );
                pick([]);
                show(null);
              }}
            >
              {m.nick}
            </button>
          ))}
        </div>
        <p>
          选满十位成员。无历史评分者按中性 50 分估计。
          {ms.length < 10 && (
            <a className="cyan" href="#9/member">
              添加好友 ›
            </a>
          )}
        </p>
        <Tabs
          items={["随机分队", "实力平衡", "擅长位置", "队长选人"]}
          v={v}
          set={(i) => {
            set(i);
            pick([]);
            show(null);
          }}
        />
        {v === 3 && (
          <>
            <p>
              先依次点选蓝、红队长，然后两队按上、野、中、下、辅顺序轮流选人。第一个位置由队长担任。
              {draft.length < 10
                ? (draft.length % 2 ? "红方" : "蓝方") + "选人"
                : "已选完"}
            </p>
            <div className="row wrap">
              {online.map((m) => (
                <button
                  key={m.name}
                  disabled={draft.includes(m)}
                  onClick={() => pick([...draft, m])}
                >
                  {m.nick}
                  {draft.includes(m)
                    ? draft.indexOf(m) % 2
                      ? " · 红"
                      : " · 蓝"
                    : ""}
                </button>
              ))}
              <button
                onClick={() => {
                  pick(draft.slice(0, -1));
                  show(null);
                }}
              >
                撤回
              </button>
            </div>
          </>
        )}
        <button
          className="primary gap"
          disabled={online.length !== 10 || (v === 3 && draft.length !== 10)}
          onClick={split}
        >
          生成对阵
        </button>
      </Card>
      {sides && (
        <Card title="赛前看点">
          <Table
            head={[
              "位置",
              "蓝方 · " + fmt(avg(sides[0], power)),
              "红方 · " + fmt(avg(sides[1], power)),
              "分差",
            ]}
            rows={roles.map((r, i) => [
              r,
              ...sides.map((a) => a[i].nick + " · " + fmt(power(a[i]))),
              signed(power(sides[0][i]) - power(sides[1][i])),
            ])}
          />
          <p>
            最值得关注的是
            {
              roles[
                top([0, 1, 2, 3, 4], (i) =>
                  Math.abs(power(sides[0][i]) - power(sides[1][i])),
                )[0]
              ]
            }
            对位。弱侧可优先换线或呼叫打野协防。比赛结束后导入模式为「内战」的十人战绩即可计分。
          </p>
        </Card>
      )}
      <Card
        title="内战积分与宿敌"
        action={<small>初始 1000 · 胜 +16 / 负 −16</small>}
      >
        <Table
          head={["成员", "积分", "场次", "胜场", "宿敌 · 对阵失利"]}
          rows={top(
            ms.map(ranking).filter((x) => x.n),
            (x) => x.points,
          ).map((x) => [x.m.nick, x.points, x.n, x.w, x.r])}
        />
      </Card>
      <Card title="内战历史">
        <MatchList gs={history} nick={nick} />
      </Card>
    </>
  );
}
export function Report(ctx) {
  let { all, data, title, nick } = ctx,
    [v, set] = useState(0),
    [d, change] = useState(date(Date.now()));
  let time = Date.parse(d + "T12:00:00+08:00"),
    from = start(v ? 6 : 5, time),
    to = v ? start(6, from + 32 * day) : from + 7 * day;
  let gs = all.filter((g) => g.creation >= from && g.creation < to),
    ms = roster(data.members, gs).filter((m) => m.a.length);
  let prior = roster(
    data.members,
    all.filter(
      (g) => g.creation >= start(v ? 6 : 5, from - day) && g.creation < from,
    ),
  );
  let best = top(ms, (m) => m.score)[0],
    five = combos(gs, 5)[0],
    crazy = top(gs, (g) => sum(g.participants, (p) => p.kills))[0],
    back = top(
      gs.filter((g) => g.win && g.early < 0),
      (g) => -g.early,
    )[0];
  let up = top(
    ms
      .map((m) => {
        let old = prior.find((x) => x.name === m.name);
        return {
          m,
          v: m.a.length >= 3 && old.a.length >= 3 ? m.score - old.score : 0,
        };
      })
      .filter((x) => x.v > 0),
    (x) => x.v,
  )[0];
  let help = top(ms, (m) => avg(m.a, (p) => p.assists))[0],
    label = v ? "月报" : "周报",
    period = date(from) + " 至 " + date(to - 1);
  let lines = gs.length
    ? [
        [
          "开黑战绩",
          gs.length + " 场　" + count(gs) + " 胜　胜率 " + pct(wr(gs)),
        ],
        [
          "最佳选手",
          best.nick +
            "　" +
            fmt(best.score) +
            " 分 · " +
            best.a.length +
            " 场" +
            warn(best.a.length),
        ],
        [
          "最佳五黑",
          five
            ? five.names.map(nick).join(" / ") +
              "　" +
              pct(wr(five.games)) +
              " · " +
              five.games.length +
              " 场" +
              warn(five.games.length)
            : "暂无五黑",
        ],
        [
          "最大进步",
          up ? up.m.nick + "　+" + fmt(up.v) + " 分" : "没有满足条件的提升",
        ],
        [
          "最热闹的一局",
          date(crazy.creation) +
            "　双方共 " +
            sum(crazy.participants, (p) => p.kills) +
            " 次击杀",
        ],
        [
          "最精彩的翻盘",
          back
            ? date(back.creation) + "　15 分钟落后 " + -back.early + " 金后取胜"
            : "暂无记录",
        ],
        [
          "金牌打工人",
          help.nick + "　场均 " + fmt(avg(help.a, (p) => p.assists)) + " 助攻",
        ],
        ["战术小结 · 下期建议", story(gs)],
      ]
    : [];
  async function poster() {
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 4600;
    let g = c.getContext("2d")!;
    g.fillStyle = "#0b1223";
    g.fillRect(0, 0, c.width, c.height);
    let img = new Image();
    img.src = "/img/Ashe_0.jpg";
    await img.decode();
    g.drawImage(img, 0, -30, 1080, 630);
    let fade = g.createLinearGradient(0, 0, 0, 560);
    fade.addColorStop(0, "#07102222");
    fade.addColorStop(1, "#0b1223");
    g.fillStyle = fade;
    g.fillRect(0, 0, 1080, 610);
    g.fillStyle = "#fff";
    g.font = "bold 64px Microsoft YaHei";
    g.fillText(title + " · " + label, 70, 375, 925);
    g.font = "32px Microsoft YaHei";
    g.fillStyle = "#74eaff";
    g.fillText(period + (ctx.space === "demo" ? " · 模拟数据" : ""), 72, 450);
    let y = 530;
    for (let [l, s] of lines) {
      g.fillStyle = "#21304d";
      g.fillRect(70, y, 940, 2);
      y += 60;
      g.font = "bold 31px Microsoft YaHei";
      g.fillStyle = "#5edfff";
      g.fillText(l, 72, y);
      g.font = "bold 39px Microsoft YaHei";
      g.fillStyle = "#fff";
      y += 65;
      if (g.measureText(s).width < 1220) {
        g.fillText(s, 72, y, 935);
        y += 60;
        continue;
      }
      let line = "";
      for (const a of s.match(/[0-9.%]+|[a-zA-Z]+|./gu) || []) {
        if (g.measureText(line + a).width > 920) {
          g.fillText(line, 72, y);
          line = "";
          y += 60;
        }
        line += a;
      }
      g.fillText(line, 72, y);
      y += 60;
    }
    const out = document.createElement("canvas");
    out.width = 1080;
    out.height = y + 80;
    g.fillStyle = "#76aac9";
    g.font = "26px Microsoft YaHei";
    g.fillText(
      "峡谷兄弟会     /     RIFT BROTHERS                               好友战队数据中心",
      72,
      y + 15,
      930,
    );
    out.getContext("2d").drawImage(c, 0, 0);
    download(out.toDataURL(), label + "-" + d + ".png");
  }
  return (
    <>
      <Card
        title={title + " · 战队" + label}
        action={<Tabs items={["周报", "月报"]} v={v} set={set} />}
      >
        <div className="row wrap">
          <input
            type="date"
            value={d}
            onChange={(e) => e.target.value && change(e.target.value)}
          />
          <button onClick={() => change(date(all[0]?.creation || Date.now()))}>
            跳至最近比赛
          </button>
          <button className="primary" disabled={!gs.length} onClick={poster}>
            导出战报长图
          </button>
        </div>
        <p>
          {period} · 最佳五黑按平滑胜率排序，进步奖要求本期与上期各至少 3 场。
        </p>
        {!gs.length && (
          <Blank msg="本期暂无比赛，点击「跳至最近比赛」查看上一份战报" />
        )}
        {lines.map(([l, s]) => (
          <div className="report" key={l}>
            <b>{l}</b>
            <span>{s}</span>
          </div>
        ))}
      </Card>
      {gs.length > 0 && <Advice key={period} ctx={ctx} gs={gs} />}
    </>
  );
}
