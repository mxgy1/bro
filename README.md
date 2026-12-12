# 过命 · 兄弟默契

> 两台手机，一个房间，各答各的，再互猜对方。
> 看看你俩是过命交情，还是塑料兄弟。

双人实时答题小游戏：原生 HTML / CSS / JS + Node.js + WebSocket，无框架、无数据库、无外部字体和图片请求。房间状态只放内存，计分和题量校验都在服务端。

![首页](preview-home.png)

## 玩法

1. **建房 / 加入**：一人开房拿到 4 位房间码，把 `/room/1234` 邀请链接甩给兄弟；另一人打开链接填个代号就能进。
2. **选板块**：双方各自在 6 个板块里选 1–6 个。
   - 简洁版：不管选几个，都是 30 题。
   - 详细版：1 个板块 30 题、2 个 40 题……6 个 80 题。
3. **第一阶段（我的答案）**：答自己选的板块，A–D 四选一，选 E「其他」可以自己填，最多 20 字。答完点「确认提交」锁答案，双方都确认才进下一阶段。提交后会把答案冻结在房间里，先答完先掉线也能原样恢复。
4. **可见性设置**：逐题决定哪些答案给兄弟看，可一键全隐藏 / 全可见。
5. **第二阶段（互猜）**：交换题目，猜兄弟会选什么。同样可以选 E。
6. **结果**：先看每个板块的默契度，再看总默契度；逐题对照能看到「他答了什么 / 你猜了什么 / 猜没猜中」。
   - 选了 E 的题不计分。
   - 排序题按「他排在第一的那一项」判分。
7. **再来一局**：双方都同意后回到选板块，房间码不变。同一房间记住抽过的题，下一局优先抽没出过的；抽完一轮才重新开始。
8. **保存结果图片**：结果页可导出 1080×1520 的 PNG，含双方代号、总默契度圆环、各板块条形、房间码、日期，右下角二维码用本地 `public/vendor/qrcode.js` 生成，不依赖外网。
9. **保存答题详情**：可选只导出我的题 / 只导出兄弟的题 / 双方全部，逐题列出题干、板块、双方答案、猜测和判定，超过 60 题自动分页。

## 预览

| 选板块 | 答题（手机） |
| --- | --- |
| ![选板块](preview-setup.png) | ![答题](preview-play.png) |

| 可见性设置 | 结果 |
| --- | --- |
| ![可见性](preview-reveal.png) | ![结果](preview-result.png) |

战报图与手机版：

| 战报图 | 手机结果页 |
| --- | --- |
| ![战报图](preview-card.png) | ![手机结果](preview-result-mobile.png) |

<img src="preview-home-mobile.png" width="300" alt="手机首页">
<img src="preview-invite-mobile.png" width="300" alt="邀请链接打开时自动填好房间码">

## 题库

`public/questions.json`，共 **360 题**，6 个板块 × 60 题（48 道四选一 + 12 道排序）：

| 板块 | 题数 | 讲什么 | 子类 |
| --- | --- | --- | --- |
| 兄弟底色 | 60 | 三观、自我认知、脾气、底线 | 世界怎么运转 / 什么最重要 / 怎么看自己 / 脾气和毛病 / 底线在哪 |
| 日常混迹 | 60 | 作息、吃喝、游戏、花钱、酒桌、身体 | 作息 / 吃什么 / 游戏和娱乐 / 怎么花钱 / 酒桌和聚会 / 身体状态 |
| 交情江湖 | 60 | 义气、借钱、沟通、边界、冲突、信任 | 义气 / 借钱还钱 / 怎么说话 / 边界和隐私 / 吵架怎么和 / 信任 |
| 成长旧账 | 60 | 童年、家庭、学校、挫折、糗事 | 小时候 / 家里那摊子 / 学校里 / 栽过的跟头 / 糗事和秘密 |
| 未来去向 | 60 | 城市、工作、成家、家庭、变故、养老 | 去哪座城 / 工作和钱 / 成家这事 / 家里的事 / 万一出事 / 老了以后 |
| 整活脑洞 | 60 | 假设题、快问快答、排序 | 假设题 / 快问快答 / 排序题 |

所有题都是「问答题人自己」的口吻：他先答自己，再猜兄弟会怎么答。难度分 L1–L4，约 14% 标了「敏感」（钱、隐私、家里的事这类）。

## 本地运行

需要 Node.js 20+。

```bash
npm install
npm start
```

打开 <http://localhost:3000>，两个浏览器（或两台手机连同一 Wi-Fi）各进一个。

没有全局 Node 时，用 DSH 自带运行时：

```powershell
$node = "C:\Users\hsj\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
& $node server.js
```

## 测试

```bash
npm test
```

覆盖：健康检查、建房 / 加入、板块与题量（简洁 30 / 详细 50）、排序草稿同步、提交锁定、可见性、互猜、双方结果一致、重连、再来一局不重复抽题、退出房间、以及「刷新后旧连接关闭不把新连接顶掉」的回归用例。

## 部署到 Render

仓库根目录已带 `render.yaml`：

```yaml
services:
  - type: web
    name: bro-quiz
    runtime: node
    plan: free
    buildCommand: npm install
    startCommand: npm start
    healthCheckPath: /healthz
    envVars:
      - key: NODE_VERSION
        value: 22.16.0
```

1. 把本目录内容传到 GitHub（`package.json` 必须在仓库根目录，不要传 `node_modules/`）。
2. Render → **New → Blueprint** → 选仓库 → Apply。
3. 等服务 Live，打开 Render 分配的域名。

如果 `bro-quiz` 这个名字已被占用，把 `render.yaml` 里的 `name` 改成全局唯一的值再 Apply / Manual sync。

也可以手动建 **Web Service**：Build Command `npm install`，Start Command `npm start`，Health Check Path `/healthz`。

服务端硬约束都已满足：读 `process.env.PORT`、监听 `0.0.0.0`、`GET /healthz` 返回纯文本 `ok`、WebSocket 固定走 `/ws`、邀请链接走 `/room/:code`、CSP 放行 `connect-src 'self' ws: wss:`。

> 免费实例空闲会休眠，第一次打开可能要等 30–60 秒；休眠 / 重启会清空内存里的房间，适合两个人一次玩完。

## 目录结构

```text
bro-quiz/
├─ public/
│  ├─ index.html        # 首页 / 选板块 / 答题 / 可见性 / 结果
│  ├─ styles.css        # 夜场配色、响应式、动效
│  ├─ app.js            # WebSocket 客户端、重连、结果图 Canvas
│  ├─ questions.json    # 由 bank/ 生成，360 题
│  └─ vendor/qrcode.js  # 本地二维码生成
├─ bank/                # 6 个板块的题库源文件（改题改这里）
├─ tools/build-bank.js  # 合并 + 校验 + 生成 questions.json
├─ server.js            # 静态服务 + WebSocket 房间 + 服务端计分
├─ test/room.test.js    # Node 内置 test runner 协议测试
├─ render.yaml
└─ package.json
```

## 改题目

题目源文件在 `bank/`，一个板块一个 JSON 数组。改完跑：

```bash
npm run bank     # 校验并重新生成 public/questions.json
npm test         # 题量变了要确认测试里的断言
```

`tools/build-bank.js` 会检查：板块 / 子类 / 难度是否合法、四选一是否正好 4 个选项、排序题是否 4–5 项、题干是否重复、选项是否重复、有没有出现恋爱向的禁用词；有问题直接失败，不会把脏数据写进线上文件。

只改配色和文案：`public/styles.css` 的 `:root` 变量，`public/app.js` 里的 `BOARD_META` 和结果图配色，`public/index.html` 的页面文案。

## 协议

WebSocket 路径：`/ws`

| 客户端 → 服务端 | 作用 |
| --- | --- |
| `{type:'create', name}` | 创建房间，成为 A |
| `{type:'join', code, name}` | 加入房间，成为 B |
| `{type:'rejoin', code, token}` | 刷新 / 断线后恢复 |
| `{type:'select', mode, boards}` | 选板块（`simple` / `detail`） |
| `{type:'answer', index, choice, text}` / `{order}` | 提交某一题（四选一 / 排序） |
| `{type:'submit'}` | 确认提交第一阶段 |
| `{type:'visibility', hidden:[...]}` | 隐藏哪些题 |
| `{type:'guess', index, choice, text}` / `{pick}` | 猜对方某一题 |
| `{type:'rematch'}` | 双方在线时重开一局 |
| `{type:'leave'}` | 离开房间 |

服务端广播 `state`：结算前只下发对方的 `progress`，`answers` 和 `result` 在双方都答完后才下发。计分、题数校验、重复提交、越界索引都在服务端完成。

## 隐私与边界

- 无账号、无第三方统计、无外部字体 / 图片请求。
- 答案只存在服务端内存和当前页面，结算前不会把对方答案发给客户端。
- 本地只存代号、房间码和重连 token 到 `localStorage`。
- 房间码是 4 位数字，适合朋友之间的小游戏，不适合承载敏感数据。

---

**答案没有对错，只有你俩到底有多熟。**
