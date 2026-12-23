import React, { useState, useId } from "react";
import { ChevronRight, Sparkles } from "lucide-react";
import {
  champs,
  date,
  avg,
  score,
  wr,
  count,
  kda,
  sum,
  roles,
  story,
} from "./model.mjs";
export const fmt = (v: any, n = 1) =>
    Number.isFinite(v) ? Number(v).toFixed(n) : "—",
  pct = (v: any, n = 1) => (Number.isFinite(v) ? fmt(v, n) + "%" : "—"),
  signed = (v) => (Number.isFinite(v) ? (v > 0 ? "+" : "") + fmt(v, 0) : "—");
export const clock = (s) =>
  String(Math.floor(s / 60)).padStart(2, "0") +
  ":" +
  String(s % 60).padStart(2, "0");
export const stamp = (t) =>
  date(t).slice(5).replace("-", "/") +
  " " +
  new Date(t + 28800000).toISOString().slice(11, 16);
export const link = (i, id = "") =>
  "#" + i + (id ? "/" + encodeURIComponent(id) : "");
export const warn = (n) => (n < 5 ? " · 样本少" : "");
export const cn = (id) => champs[id]?.[0] || "英雄 " + id;
export function Avatar({ id, size = 34, title = "", square = false }: any) {
  return id && champs[id] ? (
    <img
      alt={cn(id)}
      title={title || cn(id)}
      className={square ? "avatar sq" : "avatar"}
      style={{ width: size, height: size }}
      src={"/img/" + id + ".png"}
    />
  ) : (
    <span
      className="avatar fallback"
      title={title}
      style={{ width: size, height: size }}
    >
      {title.slice(0, 1) || "?"}
    </span>
  );
}
export function Card({ title, action, children, cls = "" }: any) {
  return (
    <section className={"panel " + cls}>
      {title && (
        <div className="heading">
          <h3>{title}</h3>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function Tabs({ items, v, set }: any) {
  return (
    <div className="tabs">
      {items.map((s, i) => (
        <button key={i} className={v === i ? "on" : ""} onClick={() => set(i)}>
          {s}
        </button>
      ))}
    </div>
  );
}
export function Stats({ items }: any) {
  return (
    <div className="stats">
      {items.map(([t, v], i) => (
        <div key={i}>
          <small>{t}</small>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  );
}
export function Table({ head, rows }: any) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {head.map((s, i) => (
              <th key={i}>{s}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((s, j) => (
                <td key={j}>{s}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <Blank />}
    </div>
  );
}
export function Blank({
  msg = "暂无符合条件的数据，请调整筛选或导入比赛",
}: any) {
  return <div className="blank">{msg}</div>;
}
export function Radar({ labels, values }: any) {
  const point = (i, r) => [
    180 + Math.sin((i * 2 * Math.PI) / labels.length) * r,
    119 - Math.cos((i * 2 * Math.PI) / labels.length) * r,
  ];
  const poly = (v) => labels.map((_, i) => point(i, v(i)).join(",")).join(" ");
  return (
    <svg className="radar" viewBox="0 0 360 239">
      {[1, 0.8, 0.6, 0.4, 0.2].map((v) => (
        <polygon
          key={v}
          points={poly(() => v * 91)}
          stroke="#334362"
          fill="#182847"
          fillOpacity=".26"
        />
      ))}
      {labels.map((l, i) => {
        let [x, y] = point(i, 91),
          [a, b] = point(i, 111);
        return (
          <g key={i}>
            <path d={"M180 119 L" + x + " " + y} stroke="#354567" />
            <text
              x={a}
              y={b + 4}
              textAnchor={
                Math.abs(a - 180) < 5 ? "middle" : a > 180 ? "start" : "end"
              }
              fill="#bbc8e0"
            >
              {l}{" "}
              <tspan fill="#5ce1ff" fontWeight="bold">
                {fmt(values[i], 0)}
              </tspan>
            </text>
          </g>
        );
      })}
      <polygon
        points={poly((i) => values[i] * 0.91)}
        fill="#1accff"
        fillOpacity=".22"
        stroke="#41d5ff"
        strokeWidth="2"
      />
      {values.map(
        (v, i) =>
          v != null && (
            <circle
              key={i}
              cx={point(i, v * 0.91)[0]}
              cy={point(i, v * 0.91)[1]}
              r="3.5"
              fill="#e7fbff"
              stroke="#20c9ff"
              strokeWidth="2"
            />
          ),
      )}
    </svg>
  );
}
export function Line({
  data,
  labels = [],
  unit = "",
  mini = false,
  color = "#35d6fb",
  fixed = false,
}: any) {
  const id = "x" + useId().replace(/[^a-z0-9]/gi, ""),
    [hover, set] = useState(-1);
  if (!data.length) return mini ? null : <Blank />;
  let lo = fixed ? 0 : Math.min(...data, 0),
    hi = fixed ? 100 : Math.max(...data, 1);
  if (mini) lo = Math.min(...data) - 0.01;
  const x = (i) => (data.length === 1 ? 300 : (600 * i) / (data.length - 1)),
    y = (n) => 154 - ((n - lo) / (hi - lo || 1)) * 148;
  const path = data
    .map((v, i) => (i ? "L" : "M") + x(i) + " " + y(v))
    .join(" ");
  const ticks = [0, 1, 2, 3, 4].map((i) => lo + (i * (hi - lo)) / 4);
  return (
    <div className={mini ? "mini" : "line"}>
      {!mini &&
        ticks.map((v, i) => (
          <small key={i} style={{ bottom: i * 25 + "%" }}>
            {Math.abs(v) >= 1000 ? fmt(v / 1000, 1) + "k" : fmt(v, 0) + unit}
          </small>
        ))}
      <svg
        viewBox="0 0 600 160"
        preserveAspectRatio="none"
        onMouseMove={(e) => {
          if (mini) return;
          let r = e.currentTarget.getBoundingClientRect();
          set(
            Math.max(
              0,
              Math.min(
                data.length - 1,
                Math.round(
                  ((e.clientX - r.left) / r.width) * (data.length - 1),
                ),
              ),
            ),
          );
        }}
        onMouseLeave={() => set(-1)}
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={color} stopOpacity=".32" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {!mini &&
          ticks.map((v) => (
            <path
              key={v}
              stroke="#2b3952"
              strokeDasharray="4 5"
              d={"M0 " + y(v) + "h600"}
            />
          ))}
        {lo < 0 && !mini && <path d={"M0 " + y(0) + "h600"} stroke="#74809c" />}
        <path d={path + " L600 160 L0 160 Z"} fill={"url(#" + id + ")"} />
        <path
          d={path}
          stroke={color}
          strokeWidth={mini ? 1.6 : 2.5}
          vectorEffect="non-scaling-stroke"
          strokeLinejoin="round"
          fill="none"
        />
        {!mini &&
          data.map((v, i) => (
            <circle
              key={i}
              cx={x(i)}
              cy={y(v)}
              r={hover === i ? 6 : 3.5}
              fill="#10213a"
              stroke={color}
              strokeWidth="2"
            />
          ))}
      </svg>
      {!mini &&
        labels.map(
          (v, i) =>
            i % Math.ceil(labels.length / 6) === 0 && (
              <em key={i} style={{ left: x(i) / 6 + "%" }}>
                {v}
              </em>
            ),
        )}
      {hover >= 0 && hover < data.length && (
        <b
          className="tip"
          style={{ left: Math.min(85, Math.max(10, x(hover) / 6)) + "%" }}
        >
          {labels[hover]}　{fmt(data[hover])}
          {unit}
        </b>
      )}
    </div>
  );
}
export function MatchList({ gs, nick }: any) {
  return (
    <div className="matchlist">
      {!gs.length && <Blank />}
      {gs.map((g) => (
        <a
          key={g.gameId}
          className={"match " + (g.win ? "won" : "lost")}
          href={link(2, g.gameId)}
        >
          <b className={g.win ? "green" : "red"}>{g.win ? "胜利" : "失败"}</b>
          <div>
            {g.mode}
            <small>{stamp(g.creation)}</small>
          </div>
          <div className="icons">
            {g.us.map((p) => (
              <Avatar
                key={p.pid}
                id={p.champ}
                size={31}
                square
                title={nick(p.name) + " · " + p.hero}
              />
            ))}
          </div>
          <strong>
            {sum(g.us, (p) => p.kills)} <i>:</i> {sum(g.them, (p) => p.kills)}
          </strong>
          <span className="duration">{clock(g.duration)}</span>
          <span className="mvp">
            <i>MVP</i> {nick(g.mvp.name)}
          </span>
          <ChevronRight size={16} />
        </a>
      ))}
    </div>
  );
}
export function Advice({ gs, ctx, extra = "" }: any) {
  let [out, set] = useState(""),
    facts = gs.length + " 场，胜率 " + pct(wr(gs)) + "。" + story(gs) + extra;
  return (
    <Card
      title={
        <>
          <Sparkles size={18} /> 战队洞察
        </>
      }
      cls="insight"
      action={<small>本地规则分析</small>}
    >
      <p>
        {story(gs)}
        {extra}
      </p>
      {ctx.data.ai ? (
        <button
          onClick={async () => {
            set("分析中…");
            try {
              set((await ctx.api({ action: "review", facts })).text);
            } catch (e) {
              set(e.message);
            }
          }}
        >
          发送汇总统计生成 AI 评价
        </button>
      ) : (
        <small>AI 评价未启用 · 可在服务端配置</small>
      )}
      {out && <p>AI 主观评价 · {out}</p>}
    </Card>
  );
}
