import { openDB, roles } from "../db.mjs";
import { pathToFileURL } from "node:url";
export function demo() {
  let n = 789;
  const rand = (x) =>
    Math.floor(((n = (n * 16807) % 2147483647) / 2147483647) * x);
  const names =
    "青山 云起 微风 星野 阿泽 果冻 小麦 唐宋 辣椒 南北 海盐 九月".split(" ");
  const pool = [
    [86, 54, 122],
    [64, 254, 121],
    [103, 7, 134],
    [51, 81, 202],
    [412, 89, 117],
  ];
  return {
    matches: Array.from({ length: 80 }, (_, i) => {
      const duration = 1260 + rand(1100),
        war = i % 8 === 4,
        win = rand(100) > 42;
      let list = [...names];
      for (let i = list.length - 1; i > 0; i--) {
        let j = rand(i + 1);
        [list[i], list[j]] = [list[j], list[i]];
      }
      let participants = Array.from({ length: 10 }, (_, j) => {
        let r = j % 5,
          tracked = war || j < 5,
          team = j < 5 ? 100 : 200;
        return {
          name: tracked ? list[j] + "#Demo" : "路人" + j,
          tracked,
          pid: j + 1,
          team,
          pos: roles[r],
          champ: pool[r][(i + (j < 5 ? 0 : 1) + r) % 3],
          rank: "黄金 II",
          kills: 2 + rand(12),
          deaths: rand(13),
          assists: rand(14) + 4,
          vision: rand(30) + (r === 4 ? 50 : 8),
          gold: (r === 4 ? 8000 : 11000) + rand(5000),
          dmg: 8000 + rand(25000),
          taken: 8000 + rand(34000),
          cs: r === 4 ? 30 : 170 + rand(80),
        };
      });
      const frames = Array.from(
        { length: 1 + Math.floor(duration / 60) },
        (_, m) => ({
          t: m * 60,
          g: participants.map((p) =>
            Math.round(500 + ((p.gold - 500) * m * 60) / duration + rand(260)),
          ),
          c: participants.map((p) => Math.floor((p.cs * m * 60) / duration)),
        }),
      );
      return {
        gameId: "demo-" + i,
        mode: war ? "内战" : "灵活组排",
        teamId: 100,
        creation: Date.now() - i * 20000000,
        duration,
        win,
        participants,
        timeline: i % 5 ? { frames } : null,
      };
    }),
  };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(openDB().ingest("demo", demo(), "模拟数据"));
