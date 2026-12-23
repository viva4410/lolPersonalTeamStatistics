import { openDB, roles } from "../db.mjs";
const [, , region, id, ...names] = process.argv;
if (
  !["asia", "americas", "europe", "sea"].includes(region) ||
  !/^([A-Z]{2,4}\d?)_\d+$/.test(id) ||
  !names.length ||
  !process.env.RIOT_API_KEY
)
  throw Error("请配置 RIOT_API_KEY 并传入路由、比赛 ID 和好友 Riot ID");
const r = await fetch(
  "https://" + region + ".api.riotgames.com/lol/match/v5/matches/" + id,
  { headers: { "X-Riot-Token": process.env.RIOT_API_KEY } },
);
if (!r.ok) throw Error("Match-V5 " + r.status);
const { info } = await r.json();
const mode = {
  420: "单双排",
  440: "灵活组排",
  400: "匹配",
  430: "匹配",
  490: "匹配",
}[info.queueId];
if (!mode) throw Error("仅支持常规峡谷对局");
const participants = info.participants.map((p) => {
  const name = p.riotIdGameName + "#" + p.riotIdTagline;
  return {
    pid: p.participantId,
    name,
    tracked: names.includes(name),
    team: p.teamId,
    pos: roles[
      ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY"].indexOf(p.teamPosition)
    ],
    champ: p.championId,
    kills: p.kills,
    deaths: p.deaths,
    assists: p.assists,
    vision: p.visionScore,
    gold: p.goldEarned,
    dmg: p.totalDamageDealtToChampions,
    taken: p.totalDamageTaken,
    pentas: p.pentaKills,
    cs: p.totalMinionsKilled + p.neutralMinionsKilled,
  };
});
const teamId = participants.find((p) => p.tracked)?.team;
if (!teamId) throw Error("未匹配好友");
console.log(
  openDB().ingest(
    "real",
    {
      matches: [
        {
          gameId: id,
          teamId,
          creation: info.gameCreation,
          duration: info.gameDuration,
          mode,
          win: info.teams.find((t) => t.teamId === teamId).win,
          participants,
        },
      ],
    },
    "Match-V5",
  ),
);
