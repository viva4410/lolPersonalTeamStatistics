# 数据接入与扩展

## 国服

[Riot 平台路由表](https://developer.riotgames.com/docs/lol#routing-values) 有 KR、JP1、NA1、TW2 等，没有中国大陆 CN 平台。zh_CN 是静态内容的语言选项。未核实到可直接用于本项目的腾讯国服公开战绩 API。因此默认读取用户指定仓库的已导出文件，不收集游戏密码、客户端令牌或本地凭据。

- 系统设置中的 GitHub 同步或 `npm run sync` 读取 master/data.js、固定的 Gist 最新版本和已核实的历史衔接版本。只做 JSON 解析，不执行远程 JS 或其中的 URL。不会向仓库回写。
- 本地导入支持 JSON、window.LOL_DATA 和 window.LOL_DELTA 格式。可将旧文件通过设置页追加至私人库。缺少快照时保留可验证的记录，来源更新后手动再同步。若历史同 ID 的数据需要更正，先备份再删除对应比赛，重新导入完整数据。
- ROFL 二进制未直接支持。收到样本后需要确认版本、授权与可提取字段。现阶段可接收符合下述结构的已解析结果。没有经济快照及事件时请省略 timeline。无需填写假数据。

## 规范文件

最简单的模板是从设置页导出 JSON。顶层对象可含 members 数组和 matches 数组，也可只传比赛数组。space 为备份所属空间，可省略。每位好友包含 name、nick、pref（首选位置或空字符串）。同一成员跨局须使用一致的游戏 ID。每场比赛必须有双方各五个席位，好友至少一人，其他席位可使用匿名代号。

| 字段 | 类型与含义 |
| --- | --- |
| gameId | 唯一字符串或整数，建议带区服前缀，仅 ASCII 字母、数字、下划线与连字符，最长 64 字符 |
| creation、duration | Unix 毫秒时间戳、实际游戏时长秒数 |
| teamId、win | 记录方 100 或 200，以及该方是否获胜的布尔值 |
| mode | 灵活组排、单双排、匹配、内战。缺失时默认灵活组排 |
| participants | 十人数组，pid 为唯一的 1～10，team 为 100 或 200，tracked 为是否好友的布尔值 |
| name、pos、champ | 游戏 ID、位置（上单、打野、中单、ADC、辅助）、官方英雄数字编号 |
| kills、deaths、assists、gold、dmg、vision | 必填非负整数，分别是击杀、死亡、助攻、获得金币、英雄伤害和视野得分 |
| rank、champName、taken、cs、pentas | 可选段位、英雄中文名、总承伤、补刀含野怪、五杀次数 |
| timeline.frames | 按时间升序的快照，t 为秒，g 为按 pid 1～10 排列的累计经济数组，c 为可选补刀数组 |
| timeline.events | 按时间升序。t 为秒，type 为 CHAMPION_KILL、ELITE_MONSTER_KILL 或 BUILDING_KILL，k 为击杀者 pid，v 为被击杀 pid，a 为助攻 pid 数组。野怪类型 m 可为 DRAGON 或 BARON_NASHOR 等。建筑类型 b 为 TOWER_BUILDING 等，team 为建筑所属方 |

内战十个席位都要标记 tracked。对局详情以 teamId 为视角，其余模式仅记录方标记好友。导入为单事务，失败回滚且给出局号。没有成员档案的好友自动建档。游戏排名字段是导出时的快照。

## 海外官方接口

先参阅 [Riot API Reference](https://developer.riotgames.com/apis/#match-v5) 并申请适用的服务器密钥。将 RIOT_API_KEY 写入未跟踪的 .env，按实际区域路由、比赛编号和好友完整 Riot ID 执行以下命令。示例编号需替换。

```sh
node --env-file=.env scripts/riot.mjs asia KR_1234567890 "好友甲#KR1" "好友乙#KR1"
```

脚本访问 Match-V5 单局详情，将已提供 Riot ID 的同队好友写入私人库。支持标准峡谷 400、420、430、440、490 队列，需要有效 teamPosition。没有自动枚举历史、抓取时间线或轮询。不得将 API 密钥放入前端。无真实海外密钥时此路径未联调。

## 服务接口

GET /api?space=real 返回 members、matches、config 及 AI 可用性。模拟空间用 space=demo。请求头 X-Rift 为 1，启用口令时另加 Authorization Bearer 口令。POST 使用 application/json，action 支持 repo、import（text 为原始文件文本）、member（name、nick、pref）、config（title、season、weights）、remove（id）及 review（facts）。不允许跨域调用。存档只对既有用户组公开，口令不区分读写权限。

## 可选 AI

在 .env 配置 AI_URL 为受信任的兼容聊天补全格式的完整 HTTPS 地址，AI_KEY 为密钥，AI_MODEL 为模型名。重启服务并点击「发送汇总统计生成 AI 评价」。未点击时没有外发 AI 请求。默认传输胜率、领先转化等摘要，不上传完整时间线和数据库。文本为主观建议，可能出现错误，复盘时以原始记录为准。未提供密钥，交付时保持关闭。
