import champs from "./champs.json" with { type: "json" };
export { champs };
export const roles = ["上单", "打野", "中单", "ADC", "辅助"],
  axes = ["对线", "发育", "输出", "团战", "生存", "贡献"];
export const defaults = [
  [23, 18, 18, 15, 16, 10],
  [12, 14, 15, 22, 13, 24],
  [22, 17, 24, 17, 12, 8],
  [15, 23, 28, 14, 13, 7],
  [8, 0, 5, 30, 19, 38],
];
export const sum = (a, f = (x) => x) => a.reduce((s, p) => s + f(p), 0),
  avg = (a, f = (x) => x) => (a.length ? sum(a, f) / a.length : null);
export const valid = (a, f) => avg(a.map(f).filter(Number.isFinite));
export const count = (a) => a.filter((x) => x.win).length,
  wr = (a) => (a.length ? (100 * count(a)) / a.length : null);
export const kda = (a) =>
  a.length
    ? sum(a, (p) => p.kills + p.assists) /
      Math.max(
        1,
        sum(a, (p) => p.deaths),
      )
    : null;
export const score = (a) => avg(a, (p) => p.score),
  top = (a, f) => a.slice().sort((x, y) => f(y) - f(x));
export function groups(a, f) {
  let m = new Map();
  for (let p of a) {
    let k = f(p);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(p);
  }
  return [...m.values()];
}
const cap = (v) => Math.max(0, Math.min(100, v));
export const day = 86400000,
  date = (t) => new Date(t + 28800000).toISOString().slice(0, 10);
export function start(period, t = Date.now(), season = "2026-01-01") {
  const s = Date.parse(date(t) + "T00:00:00+08:00");
  return [
    s,
    s - 6 * day,
    s - 29 * day,
    Date.parse(season + "T00:00:00+08:00"),
    0,
    s - ((new Date(s + 28800000).getUTCDay() + 6) % 7) * day,
    Date.parse(date(t).slice(0, 7) + "-01T00:00:00+08:00"),
  ][period];
}
export const at = (g, min) =>
  g.frames.find((f) => Math.abs(f.t - min * 60) < 10)?.diff;
export function enrich(g, w = defaults) {
  let ps = g.participants,
    us = ps.filter((p) => p.team === g.teamId),
    them = ps.filter((p) => p.team !== g.teamId);
  let frames = (g.timeline?.frames || []).map((f) => ({
    ...f,
    diff: sum(ps, (p) => f.g[p.pid - 1] * (p.team === g.teamId ? 1 : -1)),
  }));
  let events = g.timeline?.events?.map((e) => ({
    ...e,
    owner:
      e.type === "BUILDING_KILL" && e.team
        ? 300 - e.team
        : ps.find((p) => p.pid === e.k)?.team,
  }));
  let early = frames.find((f) => Math.abs(f.t - 900) < 10);
  let swings = frames
    .slice(1)
    .map((f, i) => ({
      ...f,
      change: f.diff - frames[i].diff,
      from: frames[i].t,
    }));
  let game = {
    ...g,
    frames,
    events,
    us,
    them,
    early: early?.diff,
    turn: top(swings, (x) => Math.abs(x.change))[0],
    end: sum(us, (p) => p.gold) - sum(them, (p) => p.gold),
  };
  for (let p of ps) {
    const own = p.team === g.teamId,
      side = own ? us : them,
      enemy = (own ? them : us).find((x) => x.pos === p.pos);
    const r = roles.indexOf(p.pos),
      min = g.duration / 60,
      cs = p.cs ?? frames.at(-1)?.c?.[p.pid - 1];
    const kp =
      (100 * (p.kills + p.assists)) /
      Math.max(
        1,
        sum(side, (x) => x.kills),
      );
    const damage =
        (100 * p.dmg) /
        Math.max(
          1,
          sum(side, (x) => x.dmg),
        ),
      share =
        (100 * p.gold) /
        Math.max(
          1,
          sum(side, (x) => x.gold),
        );
    const objs = events?.filter(
      (e) => e.owner === p.team && e.type === "ELITE_MONSTER_KILL",
    );
    const obj = events?.length
      ? objs?.filter((e) => e.k === p.pid || e.a?.includes(p.pid)).length
      : undefined;
    const lane =
      early && enemy ? early.g[p.pid - 1] - early.g[enemy.pid - 1] : null;
    const vpm = p.vision / min,
      dpm = p.dmg / min,
      gpm = p.gold / min,
      cpm = cs == null ? null : cs / min;
    const tank = champs[p.champ]?.slice(1).includes("Tank");
    const vision = cap((vpm / (r === 4 ? 2.9 : r === 1 ? 1.5 : 1.1)) * 85);
    const metrics = [
      lane == null ? null : 65 + lane / 48,
      r === 4 ? null : (gpm / [420, 400, 425, 450][r]) * 70,
      (dpm / [710, 650, 820, 865, 370][r]) * (tank ? 79 : 69),
      kp * 1.12,
      100 - (p.deaths / min) * 170,
      objs?.length ? 0.65 * vision + (35 * obj) / objs.length : vision,
    ].map((x) => (x == null ? null : cap(x)));
    const weights = w[r].map((n, i) => (metrics[i] == null ? 0 : n));
    const personal = sum(weights)
      ? metrics.reduce((s, x, i) => s + (x || 0) * weights[i], 0) / sum(weights)
      : 50;
    const win = own ? g.win : !g.win,
      result = g.mode === "匹配" ? 0.04 : g.mode === "内战" ? 0.06 : 0.08;
    Object.assign(p, {
      metrics,
      personal,
      kp,
      damage,
      share,
      obj,
      cpm,
      vpm,
      dpm,
      gpm,
      lane,
      win,
      score: personal * (1 - result) + (win ? 100 : 0) * result,
      game,
      hero: champs[p.champ]?.[0] || p.champName || "英雄 " + p.champ,
    });
  }
  game.friends = us.filter((p) => p.tracked);
  game.mvp = top(game.friends, (p) => p.score)[0];
  return game;
}
export function roster(members, games) {
  return members.map((m) => {
    let a = games.flatMap((g) => g.friends.filter((p) => p.name === m.name));
    let pool = top(
      groups(a, (p) => p.champ),
      (x) => x.length,
    );
    let pos = top(
      groups(a, (p) => p.pos),
      (x) => x.length,
    );
    let metrics = axes.map((_, i) => valid(a, (p) => p.metrics[i]));
    let diff =
      a.length >= 10 ? score(a.slice(0, 5)) - score(a.slice(5, 10)) : null;
    return {
      ...m,
      a,
      pool,
      pos,
      metrics,
      diff,
      main: m.pref || pos[0]?.[0].pos,
      icon: pool[0]?.[0].champ,
      rank: a.find((p) => p.rank)?.rank,
      score: score(a),
      wr: wr(a),
    };
  });
}
export function pair(a, b, role = null) {
  const find = (p) => p.game.friends.find((x) => x.name === b.name);
  let together = a.a.filter(
    (p) =>
      find(p) &&
      (!role ||
        [p.pos, find(p).pos].sort().join() === role.slice().sort().join()),
  );
  let apart = [a, b].map((m, i) =>
    m.a.filter((p) => !p.game.friends.some((x) => x.name === [b, a][i].name)),
  );
  let base = apart.every((x) => x.length) ? avg(apart, wr) : null;
  let rate = wr(together),
    n = together.length;
  let lift = base == null || !n ? null : rate - base,
    confidence = Math.min(1, ...apart.map((a) => a.length / 8));
  return {
    a,
    b,
    n,
    rate,
    base,
    lift,
    apart,
    together,
    other: together.map(find),
    index: n
      ? cap(50 + ((rate - 50 + (lift || 0) * 0.4 * confidence) * n) / (n + 8))
      : null,
  };
}
export const pairs = (ms, role = null) =>
  top(
    ms
      .flatMap((a, i) => ms.slice(i + 1).map((b) => pair(a, b, role)))
      .filter((x) => x.n),
    (x) => x.index,
  );
export function combos(gs, n) {
  const m = new Map();
  function add(g, a, i = 0, names = []) {
    if (names.length === n) {
      const id = JSON.stringify(names.slice().sort());
      if (!m.has(id)) m.set(id, { names, games: [] });
      m.get(id).games.push(g);
      return;
    }
    for (let j = i; j < a.length; j++) add(g, a, j + 1, [...names, a[j].name]);
  }
  for (let g of gs) add(g, g.friends);
  return top(
    [...m.values()],
    (x) => (count(x.games) + 4) / (x.games.length + 8),
  );
}
export const styles = [
  "最强上分",
  "最佳默契",
  "稳健运营",
  "快乐娱乐",
  "冷门绝活",
];
const pools = [
  [54, 86, 98],
  [254, 64, 113],
  [103, 3, 61],
  [51, 222, 22],
  [89, 117, 412],
];
export function traits(id) {
  let t = champs[id]?.slice(1) || [],
    has = (x) => t.includes(x),
    one = (a) => a.includes(+id);
  let ap =
    has("Mage") ||
    one([
      79, 54, 68, 517, 85, 76, 134, 131, 55, 245, 28, 30, 84, 887, 163, 68, 113,
      111,
    ]);
  let front = has("Tank") || one([86, 254, 266, 122, 875, 164, 72, 79, 897]);
  let engage = one([
    54, 89, 111, 412, 497, 79, 254, 59, 113, 32, 57, 154, 120, 72, 22, 33, 14,
    526, 516, 62, 3, 12,
  ]);
  let peel = has("Support") || one([98, 61, 3, 201, 427]);
  let cc = front || engage || peel || one([103, 134, 127, 25, 99, 518, 45, 22]);
  let late =
    has("Marksman") ||
    one([75, 45, 10, 38, 13, 887, 30, 136, 8, 90, 69, 420, 11]);
  return {
    ap,
    front,
    engage,
    peel,
    cc,
    late,
    early: !late && (has("Fighter") || has("Assassin") || engage),
  };
}
export function lineup(ms, locks = {}, style = 0) {
  if (ms.length < 5) return null;
  const chem = new Map(),
    put = (a, b) => JSON.stringify([a.name, b.name]);
  for (const x of pairs(ms)) {
    chem.set(put(x.a, x.b), x.index);
    chem.set(put(x.b, x.a), x.index);
  }
  const rows = roles.map((role, i) => {
    let fixed = ms.find((m) => locks[m.name]?.role === role);
    if (ms.filter((m) => locks[m.name]?.role === role).length > 1) return [];
    return ms
      .filter((m) => (fixed ? m === fixed : !locks[m.name]?.role))
      .flatMap((m) => {
        let a = m.a.filter((p) => p.pos === role),
          s = a.length;
        let hero = locks[m.name]?.champ,
          only = hero ? +hero : 0;
        let choices = [
          ...new Set([
            ...a.map((p) => p.champ),
            ...pools[i],
            ...(only ? [only] : []),
          ]),
        ];
        let base =
          (score(a) ?? 50) * 0.35 +
          (score(m.a.slice(0, 8)) ?? 50) * 0.2 +
          (25 * (count(a) + 4)) / (s + 8) +
          Math.min(13, Math.sqrt(s) * 3) +
          (m.main === role ? 7 : 0);
        return top(
          choices
            .map((id) => {
              let h = a.filter((p) => p.champ === id),
                n = h.length,
                t = traits(id);
              let fit =
                base +
                ((count(h) + 2) / (n + 4)) * 12 +
                Math.min(9, n * 2) +
                (n ? 5 : 0);
              if (
                only &&
                !locks[m.name]?.role &&
                !n &&
                !pools[i].includes(id) &&
                m.a.some((p) => p.champ === id)
              )
                fit -= 40;
              if (style === 2)
                fit +=
                  t.front * 3 +
                  t.peel * 3 +
                  (avg(h, (p) => p.metrics[4]) || 50) / 12;
              if (style === 3)
                fit += n ? 9 / Math.sqrt(n) + (t.engage ? 7 : 0) : 0;
              if (style === 4)
                fit += n > 0 && n <= 4 ? 10 + (score(h) - 50) / 3 : 0;
              return { m, role, id, n, h, fit, t, choices };
            })
            .filter((x) => !only || x.id === only),
          (x) => x.fit,
        ).slice(0, 4);
      });
  });
  const reserved = ms.filter((m) => locks[m.name]?.champ);
  let states = [{ items: [], value: 0 }];
  for (let row of rows) {
    let next = [];
    for (let s of states)
      for (let x of row) {
        if (
          s.items.some((y) => y.m === x.m || y.id === x.id) ||
          reserved.some((m) => m !== x.m && +locks[m.name].champ === x.id)
        )
          continue;
        let missing = reserved.filter(
          (m) => m !== x.m && !s.items.some((y) => y.m === m),
        );
        if (missing.length > 4 - s.items.length) continue;
        let bonus =
          sum(s.items, (y) => (chem.get(put(y.m, x.m)) ?? 50) - 50) *
          (style === 1 ? 1.25 : 0.15);
        next.push({ items: [...s.items, x], value: s.value + x.fit + bonus });
      }
    states = top(next, (x) => x.value).slice(0, 300);
  }
  const results = states
    .filter((s) =>
      ms.every((m) => !locks[m.name]?.champ || s.items.some((x) => x.m === m)),
    )
    .map((s) => {
      const has = (k) => s.items.some((x) => x.t[k]);
      const balance = has("ap") && s.items.some((x) => !x.t.ap);
      let good = [],
        bad = [];
      for (let [name, ok] of [
        ["混合伤害", balance],
        ["前排", has("front")],
        ["控制", has("cc")],
        ["开团", has("engage")],
        ["保护", has("peel")],
        ["前期节奏", has("early")],
        ["后期输出", has("late")],
      ])
        (ok ? good : bad).push(name);
      return {
        ...s,
        good,
        bad,
        value: s.value + good.length * (style === 2 ? 10 : 5),
      };
    });
  return top(results, (s) => s.value)[0] || null;
}
export function streak(gs) {
  if (!gs.length) return "—";
  let i = gs.findIndex((g) => g.win !== gs[0].win),
    n = i < 0 ? gs.length : i;
  return n + (gs[0].win ? " 连胜" : " 连败");
}
export function story(gs) {
  if (!gs.length) return "本期暂无记录。";
  let ahead = gs.filter((g) => g.early > 0),
    thrown = ahead.filter((g) => !g.win),
    behind = gs.filter((g) => g.early < 0);
  if (!ahead.length && !behind.length)
    return "没有可用的 15 分钟经济差，暂不评估优势转化。建议补充时间线。";
  let a =
    "15 分钟经济领先的 " +
    ahead.length +
    " 场中，" +
    thrown.length +
    " 场被翻盘。落后时赢下 " +
    count(behind) +
    " / " +
    behind.length +
    " 场。";
  let drakes = thrown.filter((g) => g.events?.length);
  if (drakes.length) {
    const less = drakes.filter(
      (g) =>
        sum(g.events, (e) =>
          e.m === "DRAGON" && e.t > 900 && e.owner
            ? e.owner === g.teamId
              ? 1
              : -1
            : 0,
        ) < 0,
    );
    a +=
      "其中 " +
      drakes.length +
      " 场被翻盘局有事件记录，" +
      less.length +
      " 场在 15 分钟后少拿小龙。" +
      (less.length
        ? "下局小龙刷新前 45 秒先回城补给，再结伴进河道布眼。"
        : "下局领先时约定先推中线，再决定转资源还是抱团拆塔。");
  } else a += "下局先约定资源团指挥，转线前确认兵线和人员。";
  return a;
}
