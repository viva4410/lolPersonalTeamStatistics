# 峡谷兄弟会

为一个固定好友群设计的中文私有战队平台。使用 React、TypeScript、Node.js HTTP 服务和 JSON 快照存储。前端已经构建，运行时无需安装 npm 依赖。所有页面从本机数据文件读取，图片随项目提供。

## 直接使用

1. 解压完整目录，安装 Node.js 24 或更新版本。当前开发机已安装 Node 24。
2. Windows 双击 start.cmd。也可以在项目目录执行 `npm start`。
3. 打开 [战队首页](http://127.0.0.1:4317/)。自定义 .env 后以控制台输出的地址为准。若端口已被当前服务占用，直接打开原地址即可。
4. 进入「系统设置」可编辑成员、调整评分、导入文件或同步 GitHub。私人和模拟数据隔离，第一次启用自动初始化模拟空间。演示内战有 12 名好友可供选择。
5. 日常使用先同步最新数据，再到「阵容推荐」勾选在线好友。系统默认勾选当前范围内至少打过五场的成员，不读取游戏在线状态。展开锁定设置可调整分路和英雄。赛后从比赛详情或「数据分析」找到被翻盘局。
6. 在「战队报告」点「跳至最近比赛」或选日期，周报按周一开始，月报按自然月计算。导出 PNG 含昵称，分享前请检查内容。

本机交付包含好友战绩，**请勿公开上传数据目录或整份压缩包**。陌生玩家名称已在入库时替换为代号。成员头像默认使用筛选期最常用的英雄，无出场时显示昵称首字。

## 数据与限制

初始私人数据取自 [lolCountingPage](https://github.com/viva4410/lolCountingPage) 和仓库声明的 [公开增量文件](https://gist.github.com/viva4410/1faa45c2b97b42ab0adc4ab48392acd7)。主文件 87 场，12 月 18 日的 [历史增量](https://gist.github.com/viva4410/1faa45c2b97b42ab0adc4ab48392acd7/b82b2e4dfd340afc983d34fd441cde0781a9cb61) 6 场，12 月 20 日增量 9 场。合并时按比赛 ID 去重，102 场 51 胜，9 个注册好友中 8 人有出场。同步是手动触发的快照更新，未来仓库改版、增量滚动或网络失败时可能不完整，可补导历史文件。未直接连接国服游戏客户端。

- 所有时间范围使用北京时间。内战单独排名，不影响组排。比赛胜负与事件来自文件，雷达、标签、MVP 和阵容为应用估计。首页 KDA 用好友总击杀与助攻之和除以总死亡数，最小分母为 1。小折线依次展示比赛时长、滚动五局胜率、滚动五局 KDA、近期累计净胜场。周荣誉按自然周，当前周无记录时显示上周。
- 默契的对照样本排除两人同队的局。两人共同样本再多，若任一方从未单独出场，也无法估计胜率提升。小样本、位置交换和其他队友都会影响解释。详情页和设置页展示计算规则。
- 位置、英雄职业与手工标签只是启发式输入，推荐器按候选评分保留有限组合，无法保证数学全局最优。不同策略可能得到同一阵容。个人表现不直接加胜分，综合表现按模式加入结果权重。全套公式见设置和 src/model.mjs。
- 源文件未提供承伤与明确的五杀字段，部分徽章无法解锁。资源按击杀方及助攻事件汇总，助攻字段缺失时会低估。团战是时间窗口推测。没有时间线时不推断操作细节。
- 默认使用统计规则复盘。配置可选 AI 后，由用户点击发送汇总数字与规则摘要，生成的文本另行标记，不作为战绩。未配置时可离线使用其他功能。

## 项目文件

| 目录或文件 | 用途 |
| --- | --- |
| DESIGN.md、schema.sql | 产品结构、关系表、索引及级联规则 |
| server.mjs、db.mjs | HTTP、访问口令、AI、解析校验、JSON 快照读写和增量同步 |
| src/main.tsx、ui.tsx、style.css | 首页、路由、通用组件、SVG 图表、响应式样式 |
| src/games.tsx、social.tsx、extra.tsx | 成员与复盘、组合分析、推荐与荣誉、内战、报告和设置 |
| src/model.mjs、champs.json | 统计、评分和推荐、英雄资料 |
| scripts | 初始化、构建、下载静态资料、同步与海外导入 |
| tests、public | 基础测试、已构建页面和英雄图片 |
| data/team.json | 当前私有记录与模拟空间，默认不纳入 Git |
| DATA.md、.env.example | 接口接入与环境配置 |

## 开发与测试

在项目根目录运行。PowerShell 如果拦截 npm.ps1，可用 npm.cmd。

```sh
npm ci
npm run typecheck
npm test
npm run build
npm start
```

前端源码变更后重新 build 并刷新，服务端变更后重新启动。无需联网即可运行 `npm test`。默认测试使用内存库，不改实际记录。执行 `npm run seed` 在默认库补齐示例数据。执行 `npm run sync` 从固定仓库同步。运行 `npm run assets` 可按脚本中指定的 Data Dragon 版本补齐缺失静态图片及刷新英雄目录。上游素材版本与国服版本可能不同。

## 私有部署

默认仅绑定 127.0.0.1。将 .env.example 复制为 .env，按需要设置 HOST、PORT、DB_PATH、TEAM_TOKEN。共享部署必须设置至少 16 位随机口令，所有持有口令的成员均有写入和删除权限。口令保存在本次浏览器会话，服务没有细分管理员权限。局域网以外建议使用私有网络与 HTTPS，勿将裸 HTTP 服务暴露到公网。启动后打开页面输入战队口令。

使用 Docker 时先在单独的 team.env 写入 TEAM_TOKEN，避免把 .env.example 中的本机 HOST 带入容器。

```sh
docker build -t rift-brothers .
docker run -d --name rift --restart unless-stopped --env-file team.env -p 127.0.0.1:4317:4317 -v rift-data:/app/data rift-brothers
```

镜像只复制运行文件，不包含私人数据。新容器可用 GitHub 同步或导入私人备份。在反向代理处配置 HTTPS、文件大小上限及访问控制。单进程写同一份 JSON 文件，避免多实例同时写共享网络盘。

## 备份和停止

设置页导出 JSON 保存对局与成员，重新导入按 ID 跳过已有对局，匹配的成员资料会更新。要完整保留设置和来源，停止服务后备份整个 data 目录。前台服务用 Ctrl+C 停止，后台实例可在任务管理器核对监听端口与进程命令后停止。无需开机自启。

英雄头像和背景使用 [Riot Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon) 的官方静态资源，版权归权利人。峡谷兄弟会是个人项目，与 Riot Games 和腾讯无隶属关系，未经其背书。公开发布前请审阅 [Riot 开发者政策](https://developer.riotgames.com/policies/general) 与数据授权范围。

## 26.12.23更新
改为适配Node20版本

为上线做的代码改动
- db.mjs：把`node:sqlite` 换成 JSON 快照 + 内存实现，`openDB / ingest / read / update / parseData / validate / repo` 接口签名全部保持不变。首次启动从`data/snapshot.json` 载入，写入落盘到`DB_PATH` （部署时指向临时目录）。
- server.mjs：演示空间判断改用`store.has()` ；新增`PUBLIC=1` 开关，跳过口令与「仅限本机」校验，便于对外访问。
- tests/core.test.mjs：唯一的 SQL 断言改为基于`read()` 统计席位，`npm test` 11 项全通过。
- 新增 data/snapshot.json：从原`team.sqlite` 导出，含 102 场真实对局、80 场模拟对局、9 + 12 位成员及全部逐分钟时间线。
