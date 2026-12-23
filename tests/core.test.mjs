import test from "node:test";
import assert from "node:assert/strict";
import { openDB, parseData, validate } from "../db.mjs";
import { demo } from "../scripts/seed.mjs";
import * as model from "../src/model.mjs";
const sample = () => demo().matches[1];
const snapshot = () => {
  const d = openDB(":memory:");
  d.ingest("demo", demo());
  const raw = d.read("demo");
  const gs = raw.matches
    .filter((g) => g.mode !== "内战")
    .map((g) => model.enrich(g));
  return { d, gs, ms: model.roster(raw.members, gs) };
};
test("仓库两个包装格式只解析 JSON", () => {
  assert.equal(
    parseData(
      'window.LOL_DATA = {"matches":[]};\nwindow.LOL_DATA_DELTA_URL = "url";',
    ).matches.length,
    0,
  );
  assert.deepEqual(parseData('window.LOL_DELTA = {"matches":[]};'), {
    matches: [],
  });
  assert.throws(() => parseData('window.LOL_DATA = {"matches":[]};alert(1)'));
});
test("导入去重、隔离空间、删除联动席位", () => {
  const { d } = snapshot();
  assert.equal(d.read("real").matches.length, 0);
  assert.equal(d.ingest("demo", demo()).skipped, 80);
  d.update("demo", { action: "remove", id: "demo-1" });
  assert.equal(
    d.read("demo").matches.reduce((n, g) => n + g.participants.length, 0),
    790,
  );
});
test("混合坏数据时整批回滚", () => {
  let d = openDB(":memory:");
  assert.throws(() =>
    d.ingest("real", { matches: [{ ...sample(), gameId: "valid-1" }, {}] }),
  );
  assert.equal(d.read("real").members.length, 0);
  let g = sample();
  g.participants[0].pid = 2;
  assert.throws(() => validate(g));
});
test("辅助低经济不会被扣分", () => {
  let g = sample(),
    h = structuredClone(g);
  h.participants[4].gold = 1;
  assert.equal(model.enrich(g).us[4].score, model.enrich(h).us[4].score);
});
test("缺失时间线不生成事件、转折或补刀", () => {
  let g = sample();
  delete g.timeline;
  delete g.participants[0].cs;
  let a = model.enrich(g);
  assert.equal(a.early, undefined);
  assert.equal(a.turn, undefined);
  assert.equal(a.events, undefined);
  assert.equal(a.us[0].cpm, null);
  assert.match(model.story([a]), /暂不评估/);
});
test("对位差使用本队视角，交换后反号", () => {
  let g = sample(),
    h = structuredClone(g);
  h.teamId = 200;
  h.win = !g.win;
  h.participants.forEach((p) => (p.tracked = p.team === 200));
  assert.equal(model.enrich(g).early, -model.enrich(h).early);
});
test("零死亡保护，评分区间和五人组合", () => {
  let { gs } = snapshot();
  assert.equal(model.kda([{ kills: 2, deaths: 0, assists: 5 }]), 7);
  assert.ok(
    gs.every((g) =>
      g.participants.every((p) => p.score >= 0 && p.score <= 100),
    ),
  );
  assert.equal(
    model.sum(model.combos(gs, 5), (x) => x.games.length),
    gs.length,
  );
});
test("组合不把同场局混进对照，缺样本不推断提升", () => {
  let { ms } = snapshot(),
    p = model.pair(ms[0], ms[1]);
  assert.equal(p.apart[0].length + p.n, ms[0].a.length);
  assert.equal(model.pair({ ...ms[0], a: p.together }, ms[1]).lift, null);
});
test("五种方案、位置英雄锁、重复约束与人数不足", () => {
  let { ms } = snapshot(),
    a = ms.slice(0, 7);
  for (let i = 0; i < 5; i++) {
    let plan = model.lineup(
      a,
      { [a[0].name]: { role: "中单", champ: 103 } },
      i,
    );
    assert.equal(plan.items[2].m, a[0]);
    assert.equal(plan.items[2].id, 103);
    assert.equal(new Set(plan.items.map((p) => p.id)).size, 5);
    assert.equal(new Set(plan.items.map((p) => p.m)).size, 5);
  }
  assert.equal(model.lineup(a.slice(0, 4)), null);
  assert.equal(
    model.lineup(a, {
      [a[0].name]: { role: "中单" },
      [a[1].name]: { role: "中单" },
    }),
    null,
  );
});
test("北京时间周一和月初", () => {
  const t = Date.parse("2026-12-20T17:00:00Z");
  assert.equal(model.date(model.start(5, t)), "2026-12-21");
  assert.equal(model.date(model.start(6, t)), "2026-12-01");
});
test("评分配置拒绝不合法行", () => {
  const d = openDB(":memory:");
  assert.throws(() =>
    d.update("real", {
      action: "config",
      season: "2026-01-01",
      title: "队伍",
      weights: [[100]],
    }),
  );
});
