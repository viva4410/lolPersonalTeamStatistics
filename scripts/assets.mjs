import fs from "node:fs";
const out = "public/img/";
fs.mkdirSync(out, { recursive: true });
async function get(url) {
  for (let i = 0; i < 4; i++)
    try {
      let r = await fetch("https://ddragon.leagueoflegends.com/cdn/" + url, {
        signal: AbortSignal.timeout(16000),
      });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
    } catch {}
  throw Error(url);
}
const version = "16.24.1";
const champs = Object.values(
  JSON.parse(await get(version + "/data/zh_CN/champion.json")).data,
);
fs.writeFileSync(
  "src/champs.json",
  JSON.stringify(
    Object.fromEntries(champs.map((c) => [c.key, [c.name, ...c.tags]])),
  ),
);
let queue = [
  ...champs.map((c) => [
    version + "/img/champion/" + c.id + ".png",
    c.key + ".png",
  ]),
  ...["Ashe_0"].map((n) => ["img/champion/splash/" + n + ".jpg", n + ".jpg"]),
];
await Promise.all(
  Array.from({ length: 7 }, async () => {
    while (queue.length) {
      let [url, path] = queue.shift();
      if (fs.existsSync(out + path)) continue;
      try {
        fs.writeFileSync(out + path, await get(url));
      } catch {
        console.error(path);
      }
    }
  }),
);
console.log("assets:", fs.readdirSync(out).length);
