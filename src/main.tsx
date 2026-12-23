import React, { useEffect, useState as state, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  UsersRound,
  Swords,
  ChartNoAxesCombined,
  Waypoints,
  Layers3,
  ShieldHalf,
  Trophy,
  FileChartColumn,
  Settings2,
  ChevronRight,
  CalendarDays,
  Database,
  Menu,
  CheckCircle2,
  Gamepad2,
  Flame,
  Target,
  TrendingUp,
  Crown,
  Handshake,
  Shield,
  ArrowUpRight,
  ChevronDown,
  Plus,
  Activity,
  Upload,
  ChartPie,
  Hexagon,
} from "lucide-react";
import {
  sum,
  avg,
  top,
  groups,
  count,
  wr,
  kda,
  score,
  pairs,
  day,
  date,
  roles,
  axes,
  start,
  enrich,
  roster,
  streak,
  defaults,
} from "./model.mjs";
import {
  Avatar,
  Card,
  Line,
  Radar,
  MatchList,
  Tabs,
  Stats,
  Advice,
  Blank,
  pct,
  fmt,
  link,
  warn,
  Table,
  signed,
} from "./ui";
import { Members, Records, Analysis } from "./games";
import { Bonds, Plans, Honors } from "./social";
import { Battle, Report, Settings } from "./extra";
import "./style.css";
const names = [
  "战队首页",
  "战队成员",
  "比赛记录",
  "数据分析",
  "默契分析",
  "阵容推荐",
  "好友内战",
  "荣誉殿堂",
  "战队报告",
  "系统设置",
];
const icons = [
  LayoutDashboard,
  UsersRound,
  Swords,
  ChartNoAxesCombined,
  Waypoints,
  Layers3,
  ShieldHalf,
  Trophy,
  FileChartColumn,
  Settings2,
];
const periods = ["今日", "近 7 天", "近 30 天", "本赛季", "全部时间"];
function Mark() {
  const uid = React.useId();
  return (
    <svg viewBox="0 0 64 64" width="39" height="42">
      <defs>
        <linearGradient id={uid} x1="0" y1="0" x2=".7" y2="1">
          <stop stopColor="#75f8ff" />
          <stop offset="1" stopColor="#3380ff" />
        </linearGradient>
      </defs>
      <path
        fill={"url(#" + uid + ")"}
        d="M2 9L25 16L32 29L39 16L62 9L51 29L46 22L39 35L47 32L32 59L17 32L25 35L18 22L13 29Z"
      />
      <path fill="#b0faff" d="M25 8L32 3L39 8L32 21Z" />
    </svg>
  );
}
function Home(ctx) {
  const { gs, ms, title, nick, all, data } = ctx,
    [metric, set] = state(0);
  const latest = gs.slice(0, 20).reverse(),
    ps = gs.flatMap((g) => g.friends);
  let since = start(5),
    weekly = all.filter((g) => g.creation >= since);
  const week = weekly.length
    ? weekly
    : all.filter((g) => g.creation >= since - 7 * day && g.creation < since);
  let members = roster(data.members, week),
    best = top(
      members.filter((m) => m.a.length),
      (m) => m.score,
    )[0],
    supp = top(
      members
        .map((m) => m.a.filter((p) => p.pos === "辅助"))
        .filter((x) => x.length),
      score,
    )[0],
    duo = pairs(members)[0];
  const trend = latest.map((g, i) =>
    gs.slice(latest.length - i - 1, latest.length - i + 4),
  );
  const cards = [
    [
      "总对局数",
      gs.length,
      Gamepad2,
      "#55bdff",
      count(gs) + " 胜　" + (gs.length - count(gs)) + " 负",
      latest.map((g) => g.duration / 60),
    ],
    [
      "战队胜率",
      pct(wr(gs)),
      Target,
      "#35e0a8",
      "近 " + latest.length + " 场　" + pct(wr(latest)),
      trend.map(wr),
    ],
    [
      "平均 KDA",
      fmt(kda(ps), 2),
      Swords,
      "#a48bff",
      ps.length
        ? ["kills", "deaths", "assists"]
            .map((k) => fmt(avg(ps, (p) => p[k])))
            .join(" / ")
        : "暂无出场",
      trend.map((a) => kda(a.flatMap((g) => g.friends))),
    ],
    [
      "当前连胜 / 连败",
      streak(gs),
      Flame,
      "#ffac63",
      gs.length ? "最近对局　" + date(gs[0].creation) : "暂无对局",
      latest.map((_, i) =>
        sum(latest.slice(0, i + 1), (g) => (g.win ? 1 : -1)),
      ),
    ],
  ];
  return (
    <>
      <div className="banner">
        <div className="brandline">
          <div className="crest">
            <Mark />
          </div>
          <div>
            <span className="eyebrow">英雄联盟　 /　 私人战队</span>
            <h1>{title}</h1>
          </div>
        </div>
        <div className="teamline">
          <div>
            {ms.slice(0, 10).map((m) => (
              <a key={m.name} href={link(1, m.name)}>
                <Avatar size={32} id={m.icon} title={m.nick} />
              </a>
            ))}
          </div>
          <a href="#1">
            {ms.length} 位成员 <ChevronRight size={14} />
          </a>
        </div>
        <a className="primary ready" href="#5">
          <Swords size={17} /> 今晚开黑 <ChevronRight size={15} />
        </a>
      </div>
      <div className="kpis">
        {cards.map(([label, v, I, color, sub, vs]: any, i) => (
          <div className="panel kpi" key={label}>
            <div>
              <span>
                <I size={17} color={color} />
                {label}
              </span>
              <strong style={{ color: i === 1 ? color : "" }}>{v}</strong>
              <small>{sub}</small>
            </div>
            <div
              title={
                ["比赛时长", "滚动五局胜率", "滚动五局 KDA", "累计净胜场"][i]
              }
            >
              <Line mini data={vs} color={color} />
            </div>
          </div>
        ))}
      </div>
      {!gs.length ? (
        <Blank />
      ) : (
        <div className="split">
          <Card
            title="近期状态"
            action={
              <Tabs items={["胜率", "KDA", "评分"]} v={metric} set={set} />
            }
          >
            <div className="formline">
              <small>近 {latest.length} 场</small>
              <div>
                {latest.map((g) => (
                  <a
                    key={g.gameId}
                    title={date(g.creation) + " " + (g.win ? "胜" : "负")}
                    href={link(2, g.gameId)}
                    className={g.win ? "w" : "l"}
                  >
                    {g.win ? "胜" : "负"}
                  </a>
                ))}
              </div>
              <b className="green">{count(latest)}胜</b>
              <b className="red">{latest.length - count(latest)}负</b>
            </div>
            <div className="legend">
              <i />
              滚动 5 局{["胜率", "KDA", "评分"][metric]}　·　从左至右由旧到新
            </div>
            <Line
              fixed={!metric}
              unit={!metric ? "%" : ""}
              labels={latest.map((g) =>
                date(g.creation).slice(5).replace("-", "/"),
              )}
              data={trend.map((a) =>
                metric
                  ? [kda, score][metric - 1](a.flatMap((g) => g.friends))
                  : wr(a),
              )}
            />
          </Card>
          <Card
            title="位置实力"
            action={
              <a href="#3" className="more">
                综合评分 <ChevronRight size={14} />
              </a>
            }
          >
            <Radar
              labels={roles}
              values={roles.map((r) => score(ps.filter((p) => p.pos === r)))}
            />
          </Card>
        </div>
      )}
      <div className="split">
        <Card
          title="最近比赛"
          action={
            <a href="#2" className="more">
              全部记录 <ChevronRight size={14} />
            </a>
          }
        >
          <MatchList gs={gs.slice(0, 5)} nick={nick} />
        </Card>
        <div className="stack">
          <Card
            title={weekly.length ? "本周荣誉" : "上周荣誉"}
            action={
              <a href="#7" className="more">
                荣誉殿堂 <ChevronRight size={14} />
              </a>
            }
          >
            {week.length ? (
              [
                [
                  Crown,
                  "战队 MVP",
                  best.nick,
                  fmt(best.score) + " 分",
                  best.icon,
                ],
                [
                  Shield,
                  "最佳辅助",
                  supp ? nick(supp[0].name) : "—",
                  fmt(score(supp || [])) + " 分",
                  supp?.[0].champ,
                ],
                [
                  Handshake,
                  "最佳搭档",
                  duo ? duo.a.nick + " × " + duo.b.nick : "—",
                  duo ? pct(duo.rate) + " / " + duo.n + "局" : "",
                  duo?.a.icon,
                ],
              ].map(([I, t, n, v, id]: any) => (
                <div className="award" key={t}>
                  <I size={17} />
                  {t}
                  <Avatar id={id} size={25} />
                  <b>{n}</b>
                  <small>{v}</small>
                </div>
              ))
            ) : (
              <Blank msg="本周和上周暂无记录" />
            )}
          </Card>
          <Advice gs={gs} ctx={ctx} />
        </div>
      </div>
    </>
  );
}
function App() {
  let [space, spaceSet] = state(
      localStorage.space === "demo" ? "demo" : "real",
    ),
    [data, save] = state<any>(null),
    [route, routeSet] = state(location.hash),
    [period, setPeriod] = state(4),
    [error, err] = state(""),
    [notice, tell] = state(""),
    [menu, toggle] = state(false),
    [fun, mode] = state(localStorage.fun === "yes");
  const api = async (a?: any) => {
    let r = await fetch("/api?space=" + space, {
        method: a ? "POST" : "GET",
        headers: {
          "X-Rift": "1",
          "Content-Type": "application/json",
          Authorization: "Bearer " + (sessionStorage.token || ""),
        },
        body: a ? JSON.stringify(a) : undefined,
      }),
      j = await r.json();
    if (!r.ok) throw Error(j.error);
    return j;
  };
  const load = async () => {
    try {
      save(await api());
      err("");
    } catch (e) {
      err(e.message);
    }
  };
  const msg = (s) => {
    tell(s);
    setTimeout(() => tell(""), 5000);
  };
  const change = async (a) => {
    try {
      let r = await api(a);
      await load();
      msg(
        r.added != null
          ? "新增 " +
              r.added +
              " 场，跳过 " +
              r.skipped +
              " 场。" +
              (r.warning || "")
          : "已保存",
      );
      return true;
    } catch (e) {
      msg(e.message);
      return false;
    }
  };
  useEffect(() => {
    load();
  }, [space]);
  useEffect(() => {
    let h = () => {
      routeSet(location.hash);
      toggle(false);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);
  let [key, raw] = route.slice(1).split("/"),
    i = names[+key] ? +key : 0,
    id = "";
  try {
    id = decodeURIComponent(raw || "");
  } catch {}
  const games = useMemo(
    () =>
      data
        ? structuredClone(data.matches).map((g) =>
            enrich(g, data.config.weights),
          )
        : [],
    [data],
  );
  if (!data)
    return (
      <div className="blank">
        {error ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sessionStorage.token = new FormData(e.currentTarget).get("token");
              load();
            }}
          >
            {error}{" "}
            <input name="token" type="password" placeholder="战队口令" />
            <button>进入</button>
          </form>
        ) : (
          "正在加载战队数据…"
        )}
      </div>
    );
  const title = data.config.title || "峡谷兄弟会",
    all = games.filter((g) => g.mode !== "内战"),
    gs = all.filter(
      (g) => g.creation >= start(period, Date.now(), data.config.season),
    );
  const ms = roster(data.members, gs),
    nick = (n) => ms.find((m) => m.name === n)?.nick || n;
  const Page = [
    Home,
    Members,
    Records,
    Analysis,
    Bonds,
    Plans,
    Battle,
    Honors,
    Report,
    Settings,
  ][i];
  const ctx = {
    gs,
    ms,
    nick,
    all,
    games,
    data,
    title,
    id,
    period,
    api,
    msg,
    change,
    fun,
    space,
    setPeriod,
    setSpace: (s) => {
      if (space !== s) {
        localStorage.space = s;
        save(null);
        spaceSet(s);
        setPeriod(4);
        location.hash = "0";
      }
    },
  };
  return (
    <>
      <aside className={menu ? "show" : ""}>
        <a className="logo" href="#0">
          <Mark />
          <div>
            峡谷兄弟会<small>RIFT BROTHERS</small>
          </div>
        </a>
        <nav>
          {names.map((n, j) => {
            let I = icons[j];
            return (
              <React.Fragment key={j}>
                {[0, 4, 7, 9].includes(j) && (
                  <small>
                    {
                      {
                        0: "战队中心",
                        4: "组队工具",
                        7: "荣誉与分享",
                        9: "管理",
                      }[j]
                    }
                  </small>
                )}
                <a
                  className={i === j ? "active" : ""}
                  href={"#" + j}
                  onClick={() => toggle(false)}
                >
                  <I size={18} />
                  {n}
                </a>
              </React.Fragment>
            );
          })}
        </nav>
        <a href="#9" className="db">
          <Database size={18} />
          <div>
            {space === "demo" ? "演示空间" : "私人数据库"}
            <small>
              <i />
              {games.length} 场 · 本地存储
            </small>
          </div>
          <ChevronRight size={15} />
        </a>
      </aside>
      {menu && <div className="scrim" onClick={() => toggle(false)} />}
      <main>
        <header>
          <button className="mobile" onClick={() => toggle(true)}>
            <Menu size={18} />
          </button>
          <h2>{names[i]}</h2>
          {space === "demo" && <span className="badge">模拟数据</span>}
          <div className="spacer" />
          <button
            className="plain mode"
            onClick={() => {
              localStorage.fun = fun ? "no" : "yes";
              mode(!fun);
            }}
          >
            <Gamepad2 size={17} />
            {fun ? "娱乐模式" : "专业模式"}
          </button>
          {![6, 8, 9].includes(i) && (!id || i === 1) && (
            <label className="filter">
              <CalendarDays size={16} />
              <select
                aria-label="时间范围"
                value={period}
                onChange={(e) => setPeriod(+e.target.value)}
              >
                {periods.map((s, i) => (
                  <option key={i} value={i}>
                    {s}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} />
            </label>
          )}
          <a href="#9/import" className="btn import">
            <Upload size={15} />
            导入数据
          </a>
        </header>
        <article key={route + space + period}>
          <Page {...ctx} />
        </article>
      </main>
      {notice && <div className="toast">{notice}</div>}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
