import http from "node:http";
import fs from "node:fs";
import { gzipSync } from "node:zlib";
import { openDB, repo } from "./db.mjs";
import { demo } from "./scripts/seed.mjs";
const {
  HOST = "127.0.0.1",
  PORT = 4317,
  TEAM_TOKEN,
  PUBLIC,
  AI_URL,
  AI_KEY,
  AI_MODEL,
} = process.env;
const open = PUBLIC === "1";
if (
  !open &&
  !["localhost", "127.0.0.1"].includes(HOST) &&
  (!TEAM_TOKEN || TEAM_TOKEN.length < 16)
)
  throw Error("共享部署需至少 16 位 TEAM_TOKEN");
const store = openDB();
if (!store.has("demo")) store.ingest("demo", demo(), "模拟数据");
const ai = !!(AI_URL && AI_KEY && AI_MODEL);
async function review(facts) {
  if (!ai) throw Error("尚未配置 AI");
  const r = await fetch(AI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + AI_KEY,
    },
    body: JSON.stringify({
      model: AI_MODEL,
      messages: [
        {
          role: "system",
          content:
            "你是英雄联盟教练。仅根据用户提供的汇总统计，给出简短中文评价和两条可执行建议，共120字内。不得推断未记录的操作、因果和事件，证据不足明确指出。",
        },
        { role: "user", content: String(facts).slice(0, 800) },
      ],
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!r.ok) throw Error("AI 服务返回 " + r.status);
  return { text: (await r.json()).choices[0].message.content };
}
const server = http.createServer(async (req, res) => {
  const send = (v, status = 200) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json;charset=utf-8");
    const b = JSON.stringify(v);
    if (b.length > 4000 && req.headers["accept-encoding"]?.includes("gzip")) {
      res.setHeader("Content-Encoding", "gzip");
      res.end(gzipSync(b));
    } else res.end(b);
  };
  try {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self';img-src 'self' data: blob:;style-src 'self' 'unsafe-inline';frame-ancestors 'none';base-uri 'none'",
    );
    const u = new URL(req.url, "http://localhost");
    if (u.pathname === "/api") {
      res.setHeader("Cache-Control", "no-store");
      if (
        !open &&
        !TEAM_TOKEN &&
        !["127.0.0.1", "localhost"].includes(req.headers.host?.split(":")[0])
      )
        return send({ error: "仅限本机" }, 403);
      if (
        !open &&
        (req.headers["x-rift"] !== "1" ||
          (TEAM_TOKEN && req.headers.authorization !== "Bearer " + TEAM_TOKEN))
      )
        return send({ error: "请输入战队口令" }, 401);
      const space = u.searchParams.get("space") === "demo" ? "demo" : "real";
      if (req.method === "GET") return send({ ...store.read(space), ai });
      if (
        req.method !== "POST" ||
        !req.headers["content-type"]?.startsWith("application/json")
      )
        return send({ error: "请求类型错误" }, 400);
      let body = "",
        n = 0;
      req.setEncoding("utf8");
      for await (const chunk of req) {
        n += chunk.length;
        if (n > 24000000) throw Error("文件超过上限");
        body += chunk;
      }
      const a = JSON.parse(body);
      if (a.action === "repo" && space === "real") {
        let data = await repo();
        return send({
          ...store.ingest(space, data, "lolCountingPage"),
          warning: data.warning,
        });
      }
      if (a.action === "review") return send(await review(a.facts));
      const result = store.update(space, a);
      return send(result?.added != null ? result : { ok: true });
    }
    const p = u.pathname === "/" ? "/index.html" : u.pathname;
    if (
      !/^\/(index\.html|app\.js|app\.css|img\/[\w-]+\.(png|jpg))$/.test(p) ||
      !fs.existsSync("public" + p)
    )
      return send({ error: "页面不存在" }, 404);
    res.setHeader(
      "Content-Type",
      {
        html: "text/html;charset=utf-8",
        js: "text/javascript",
        css: "text/css",
        jpg: "image/jpeg",
        png: "image/png",
      }[p.split(".").pop()],
    );
    if (p.startsWith("/img/")) res.setHeader("Cache-Control", "max-age=86400");
    fs.createReadStream("public" + p).pipe(res);
  } catch (e) {
    send(
      {
        error:
          e instanceof SyntaxError
            ? "JSON 格式错误，请使用导出格式"
            : e.message.slice(0, 150),
      },
      400,
    );
  }
});
server.listen(Number(PORT), HOST, () =>
  console.log("峡谷兄弟会 http://" + HOST + ":" + PORT),
);
