import fs from "node:fs";
import path from "node:path";
export const roles = ["上单", "打野", "中单", "ADC", "辅助"];
export function parseData(text) {
  let d = JSON.parse(
    text
      .trim()
      .replace(/^window\.LOL_(DATA|DELTA)\s*=\s*/, "")
      .replace(/;\s*window\.LOL_DATA_DELTA_URL\s*=\s*"[^"]*";?\s*$/, "")
      .replace(/;\s*$/, ""),
  );
  if (Array.isArray(d?.players))
    d.players = d.players.filter((p) => str(p.name));
  if (Array.isArray(d)) d = { matches: d };
  check(d && Array.isArray(d.matches), "需提供 matches 数组");
  return d;
}
function check(ok, msg) {
  if (!ok) throw Error(msg);
}
const str = (s, n = 60) =>
  typeof s === "string" &&
  s.trim().length > 0 &&
  s.length <= n &&
  !/[\x00-\x1f]/.test(s);
const num = (n, limit = 1e7) => Number.isInteger(n) && n >= 0 && n <= limit;
export function validate(g) {
  check(
    g &&
      /^[\w-]{1,64}$/.test(String(g.gameId ?? "")) &&
      Number.isSafeInteger(g.creation) &&
      g.creation > 1e12 &&
      g.creation < 4e12 &&
      num(g.duration, 36000) &&
      g.duration > 0 &&
      typeof g.win === "boolean" &&
      [100, 200].includes(g.teamId),
    "比赛 ID、毫秒时间、秒时长、胜负或阵营不合法",
  );
  check(
    !g.mode || ["内战", "匹配", "灵活组排", "单双排"].includes(g.mode),
    "不支持的比赛模式",
  );
  const ps = g.participants;
  check(
    Array.isArray(ps) &&
      ps.length === 10 &&
      [100, 200].every((t) => ps.filter((p) => p.team === t).length === 5) &&
      new Set(ps.map((p) => p.pid)).size === 10,
    "需要双方各 5 名玩家和唯一 pid",
  );
  check(
    ps.some((p) => p.tracked && p.team === g.teamId) &&
      new Set(ps.filter((p) => p.tracked).map((p) => p.name)).size ===
        ps.filter((p) => p.tracked).length,
    "需要己方好友，好友不可重复",
  );
  check(
    g.mode === "内战"
      ? ps.every((p) => p.tracked)
      : ps.every((p) => !p.tracked || p.team === g.teamId),
    "内战需十名好友，组排好友须同侧",
  );
  for (let p of ps) {
    check(
      str(p.name) &&
        typeof p.tracked === "boolean" &&
        roles.includes(p.pos) &&
        num(p.pid, 10) &&
        p.pid &&
        num(p.champ, 9999) &&
        p.champ &&
        ["kills", "deaths", "assists", "gold", "vision", "dmg"].every((k) =>
          num(p[k]),
        ) &&
        ["taken", "cs", "pentas"].every((k) => p[k] == null || num(p[k])),
      "成员、位置、英雄或战绩字段错误",
    );
  }
  const tl = g.timeline;
  if (tl != null) {
    check(typeof tl === "object" && !Array.isArray(tl), "时间线格式错误");
    for (let a of ["frames", "events"])
      if (tl[a] != null)
        check(
          Array.isArray(tl[a]) &&
            tl[a].every(
              (f, i) =>
                num(f.t, g.duration + 120) &&
                (!i || tl[a][i - 1].t <= f.t) &&
                (a === "frames"
                  ? ["g", "c"].every(
                      (k) =>
                        (k === "c" && f[k] == null) ||
                        (Array.isArray(f[k]) &&
                          f[k].length === 10 &&
                          f[k].every((x) => num(x))),
                    )
                  : str(f.type) &&
                    ["k", "v"].every((k) => f[k] == null || num(f[k], 10)) &&
                    (f.a == null ||
                      (Array.isArray(f.a) && f.a.every((x) => num(x, 10)))) &&
                    [f.b, f.m].every((x) => x == null || str(x))),
            ),
          "异常时间线 " + a,
        );
  }
}
const blank = () => ({ members: [], games: [], config: {} });
const empty = () => ({ real: blank(), demo: blank() });
function load(file) {
  if (file === ":memory:") return empty();
  const snapshot = process.env.SNAPSHOT_PATH || "data/snapshot.json";
  const src = fs.existsSync(file)
    ? file
    : fs.existsSync(snapshot)
      ? snapshot
      : null;
  if (!src) return empty();
  const d = JSON.parse(fs.readFileSync(src, "utf8"));
  const s = empty();
  for (const k of ["real", "demo"]) {
    const v = d?.spaces?.[k];
    if (!v) continue;
    s[k].members = (v.members || []).map((m) => ({
      name: m.name,
      nick: m.nick,
      pref: m.pref || "",
    }));
    s[k].games = (v.games || []).map((g) => ({
      ...g,
      seats: g.seats || [],
    }));
    s[k].config = v.config && typeof v.config === "object" ? v.config : {};
  }
  return s;
}
function persist(file, state) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(state));
  fs.renameSync(tmp, file);
}
export function openDB(file = process.env.DB_PATH || "data/team.json") {
  const memory = file === ":memory:";
  const state = load(file);
  const save = () => memory || persist(file, state);
  const space = (s) => (state[s] ||= blank());
  const member = (s, name, nick = name.split("#")[0].replace(/^SWZ丶/, "") || name, pref = "") => {
    check(
      str(name) && str(nick) && (!pref || roles.includes(pref)),
      "成员信息不完整",
    );
    let m = s.members.find((x) => x.name === name);
    if (!m) {
      m = { name, nick, pref: pref || "" };
      s.members.push(m);
    }
    return m;
  };
  function ingest(name, data, source = "文件导入") {
    check(
      !data.space || name === data.space,
      "备份所属空间不同，请先切换私人或模拟数据",
    );
    check(
      name !== "real" ||
        !data.matches.some(
          (g) =>
            String(g?.gameId).startsWith("demo-") || g?.source === "模拟数据",
        ),
      "模拟记录只能导入演示空间",
    );
    for (const [i, g] of data.matches.entries())
      try {
        validate(g);
      } catch (e) {
        throw Error("第 " + (i + 1) + " 局 · " + e.message);
      }
    const s = space(name);
    let added = 0;
    for (const g of data.matches) {
      const id = String(g.gameId);
      if (s.games.some((x) => x.id === id)) continue;
      added++;
      const seats = g.participants.map((p) => {
        if (p.tracked) member(s, p.name);
        return {
          pid: p.pid,
          team: p.team,
          name: p.tracked ? p.name : "路人 " + p.pid,
          tracked: !!p.tracked,
          pos: p.pos,
          champ: p.champ,
          stats: {
            kills: p.kills,
            deaths: p.deaths,
            assists: p.assists,
            gold: p.gold,
            vision: p.vision,
            dmg: p.dmg,
            taken: p.taken,
            cs: p.cs,
            pentas: p.pentas,
            rank: str(p.rank) ? p.rank : "",
            champName: str(p.champName) ? p.champName : "",
          },
        };
      });
      s.games.push({
        id,
        creation: g.creation,
        duration: g.duration,
        mode: ["内战", "匹配", "灵活组排", "单双排"].includes(g.mode)
          ? g.mode
          : "灵活组排",
        side: g.teamId,
        win: +g.win,
        source,
        timeline: g.timeline ?? null,
        seats,
      });
    }
    for (const p of data.players || []) member(s, p.name);
    for (const m of data.members || []) {
      const rec = member(s, m.name, m.nick, m.pref);
      if (str(m.nick) && (!m.pref || roles.includes(m.pref))) {
        rec.nick = m.nick;
        rec.pref = m.pref || "";
      }
    }
    save();
    return { added, skipped: data.matches.length - added };
  }
  function read(name) {
    const s = space(name);
    return {
      members: s.members.map((m) => ({
        name: m.name,
        nick: m.nick,
        pref: m.pref || "",
      })),
      matches: s.games
        .slice()
        .sort((a, b) => b.creation - a.creation)
        .map((g) => ({
          gameId: g.id,
          creation: g.creation,
          duration: g.duration,
          mode: g.mode,
          teamId: g.side,
          win: !!g.win,
          source: g.source,
          timeline: g.timeline ?? null,
          participants: g.seats
            .slice()
            .sort((a, b) => a.pid - b.pid)
            .map((x) => ({
              pid: x.pid,
              team: x.team,
              name: x.name,
              tracked: !!x.tracked,
              pos: x.pos,
              champ: x.champ,
              ...x.stats,
            })),
        })),
      config: s.config || {},
    };
  }
  function has(name) {
    return space(name).games.length > 0;
  }
  function update(name, a) {
    const s = space(name);
    if (a.action === "remove") {
      const i = s.games.findIndex((g) => g.id === a.id);
      if (i < 0) return { ok: true };
      s.games.splice(i, 1);
      save();
      return { ok: true };
    }
    if (a.action === "member") {
      check(str(a.nick), "请填写好友昵称");
      const m = member(s, a.name, a.nick, a.pref);
      m.nick = a.nick;
      m.pref = a.pref || "";
      save();
      return { ok: true };
    }
    if (a.action === "config") {
      check(
        str(a.title, 30) &&
          str(a.season) &&
          /^\d{4}-\d\d-\d\d$/.test(a.season) &&
          Array.isArray(a.weights) &&
          a.weights.length === 5 &&
          a.weights.every(
            (row) =>
              Array.isArray(row) &&
              row.length === 6 &&
              row.every((n) => num(n, 100)) &&
              row.reduce((x, y) => x + y, 0) === 100,
          ),
        "检查名称、赛季或位置权重（每行合计 100）",
      );
      s.config = a;
      save();
      return { ok: true };
    }
    if (a.action === "import") return ingest(name, parseData(a.text));
    throw Error("不支持的操作");
  }
  return { ingest, read, update, has };
}
export async function repo() {
  const r = await fetch(
    "https://raw.githubusercontent.com/viva4410/lolCountingPage/master/data.js",
    { signal: AbortSignal.timeout(25000) },
  );
  if (!r.ok) throw Error("GitHub 返回 " + r.status);
  const base = parseData(await r.text());
  try {
    const delta = parseData(
      await (
        await fetch(
          "https://gist.githubusercontent.com/viva4410/1faa45c2b97b42ab0adc4ab48392acd7/raw/data.js",
          { signal: AbortSignal.timeout(15000) },
        )
      ).text(),
    );
    if (
      base.matches.length === 87 &&
      base.summary?.lastGame === 1797429858756 &&
      delta.base?.games >= 93
    ) {
      const bridge = await fetch(
        "https://gist.githubusercontent.com/viva4410/1faa45c2b97b42ab0adc4ab48392acd7/raw/b82b2e4dfd340afc983d34fd441cde0781a9cb61/data.js",
        { signal: AbortSignal.timeout(15000) },
      )
        .then((r) => (r.ok ? r.text() : null))
        .catch(() => null);
      if (bridge) {
        const middle = parseData(bridge);
        if (
          middle.base?.lastGame === base.summary.lastGame &&
          middle.matches.length === 6
        )
          base.matches.push(...middle.matches);
      }
    }
    if (delta.base?.games > base.matches.length)
      base.warning =
        "增量所需基线为 " +
        delta.base.games +
        " 场，仓库提供 " +
        base.matches.length +
        " 场，可能缺局";
    base.matches.push(...delta.matches);
  } catch {
    base.warning = "增量暂不可用，仅导入仓库主文件";
  }
  return base;
}
