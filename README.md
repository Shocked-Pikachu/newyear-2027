# 新年星轨手札

Interactive New Year 2027 web activity for Peking University School of Physics (**北京大学物理学院**). Users pick one of 18 retrospective words for 2026, choose 5–8 wishes for 2027 (out of 152), and generate a personalized star-trajectory poster card plus a collective wish cloud.

---

## Directory Structure

| File | Description |
| :--- | :--- |
| `newyear.html` | Web app derived from `../新年初值/年度卡片v4.3/新年星轨手札_八景版.html` with per-scene lazy artwork loading and Noto Serif SC variable fonts. |
| `art/` | Eight 512×768 WebP scenes and two 980×580 pre-rendered headers. |
| `fonts/` | A small first-screen subset and the v4.3 variable font for selections and exports. |
| `data/` | Lossless trajectory initial conditions for the eight models. |
| `_worker.js` | Cloudflare Pages Functions Worker handling asset delivery, the `/screen` redirect and voting endpoints backed by D1 (`env.DB`). |
| `server.py` | Local Python HTTP + SQLite (`wishes8.sqlite3`) preview server with both voting APIs. |
| `how-domain-works.html` | Interactive visual explainer of how Spaceship (registrar) + Cloudflare (DNS, HTTPS, CDN, Pages) connect `pkuphymedia.com`. |
| `README.md` | This handoff guide for collaborators and AI agents. |

---

## App Modes & API Contract (`newyear.html`)

`newyear.html` switches behavior based on `location.pathname`:

- **Standalone / Static mode** (`/newyear.html`):
  - No backend required. Generates cards locally in the browser and renders the wish cloud using 400 simulated votes plus the user's own selection.
- **Live voting mode** (`/`, `/live`, `/live/`):
  - Generates a 32-hex-char anonymous client ID stored in `localStorage` (`orbit27eight`).
  - Submits votes to `POST /api/v43` with JSON body `{ "id": "<32-hex>", "words": [int, ...] }` (5–8 unique integers in `0..151`).
  - Server hashes `id` with SHA-256 to deduplicate/replace a user's previous vote and returns `{ "n": <unique_voter_count>, "c": [<152 counts>] }`.
- **Big-screen display mode** (`/screen/`):
  - Renders the live wish cloud board (`board()`) by polling `GET /api/v43`. The legacy `/api` endpoint remains available in the old 112-item order.

---

## Cloudflare Pages deployment at v4.3 release

`newyear.html` (v4.3) and `_worker.js` are deployed to **Cloudflare Pages** with a **Cloudflare D1** database for real-time word cloud aggregation.

- **Cloudflare Account:** `Pkuphyxmt@163.com's Account` (`de00fbc2c7c26d54852931ab387f6c59`)
- **Pages Project:** `newyear-2027` (production branch: `main`, `compatibility_date: 2026-12-25`)
- **D1 Database:** `newyear-2027-wishes` (`f1c6f987-7dc7-4a7f-a17c-51d331b12bb7`, region hint: `apac`, bound as `DB`)
- **Live Participant URL:** https://pkuphymedia.com/ (302 → https://pkuphymedia.com/live/)
- **Live Big-Screen Word Cloud:** https://pkuphymedia.com/screen/
- **Real-Time API:** `GET / POST https://pkuphymedia.com/api/v43`
- **Offline Preview URL:** https://pkuphymedia.com/newyear.html
- **Default Pages URL:** https://newyear-2027-d29.pages.dev/
- **Cloudflare Dashboard:** https://dash.cloudflare.com/de00fbc2c7c26d54852931ab387f6c59/pages/view/newyear-2027
- **Asset Mapping:** `/index.html`, `/live/index.html`, `/screen/index.html`, and `/newyear.html` all map to the same HTML asset hash.

### 2026-12-28 v4.3 发布

北京时间 15:31:11 已发布到正式域名。生产版本 `907a5d9e-976a-4529-a4e0-8d623274c517`，预览版本 `85b46570-f8b1-4b7b-97a6-deffc489374b`，上一生产版本见下方 12 月 26 日记录。发布清单共 27 条路径，包含 24 个独立静态资源，另附 `_worker.js`。

- 新版标题为「新年星轨手札」。已同步 18 个回望词、寄语、选词与海报排版。原稿的试跑说明仍写着 112 项，实际配置及 HTML 有 8 组各 15 项具体愿望和 4 项概括词，共 152 项。
- 保留原 D1 的 `choices` 表。客户端提交 v4.3 展示序号，Worker 的 `V43_IDS` 和本地服务的 `WORD_IDS` 负责转换成固定存储编号。前 8 组各沿用原组 12 个位置，改写过的文案继承原位置的票数，旧概括词按词名对应。新增 40 项使用存储编号 112–151。老客户端仍可用 `/api` 查看原有 112 项或替换本人的票。将来调整词序时应一起更新映射，避免同一编号指向不同选项。
- 沿用 v4.2 的 8 张按需加载插画、2 张兼容图集及弱网出图逻辑。轨迹初值按原精度编码为小端有符号 32 位整数，前 3,888 个三元组使用 3 位小数，其余使用 7 位。全部 10,368 个初值和索引逐项相等，18 × 8 组轨迹参数与原稿一致。相同字体与插画下，8 组导出 JPEG 在初值编码前后哈希一致。
- 使用 Noto Serif SC 可变字体的 400–700 字重子集，保留字体许可信息。新版仅加载一个 240,544 字节的 WOFF2，旧版 12 份合计 469,808 字节。新版 HTML 为 243,692 字节，Node 默认 gzip 后为 144,704 字节，上版上线文件 gzip 后为 159,357 字节。离线原稿含全部插画，gzip 后为 774,402 字节。以上 HTML 大小均单独统计。
- 本地 Worker 配合内存 SQLite 验证全部 152 个编号、旧票映射、改票、重复项与边界校验。独立 Edge 和临时 SQLite 覆盖 8 个主题、无效图片、超时、完全离线出图、补图和大屏。预览和正式 D1 共用数据库，浏览器测试拦截模拟投票，避免写入测试数据。

- 两个预览地址、正式主域和 www 入口分别通过 33/33 项检查，覆盖入口跳转、HTML、全部图片和字体、缓存及两个版本的词云接口。正式站新旧接口的 112 个对应项逐项一致，核验时共 20 份心愿单、126 次选择。空提交返回 400。390×844 的 Edge 手机视口下验证了标题、「其他」三行寄语、1008×1792 海报及其下载链接、弱网出图和恢复、大屏读取，无脚本异常。测试经过 LAX 节点，未覆盖大陆微信真机和高并发压测。

### 2026-12-26 星轨生成失败修复

**发布状态**　2026-12-26 20:03:44（北京时间）已发布到 `pkuphymedia.com` 和 `www.pkuphymedia.com`。生产部署 `690003a7-f624-47e5-a119-c4c99ce16b32`，预览部署 `cdd837a4-4aef-4430-8796-fdd5a567c819`，上一生产版本 `d5ae922d-c19b-45f9-b319-c61803ebf802`。已用 `cf pages get newyear-2027` 确认当前部署成功，生产 D1 仍绑定上方的 `newyear-2027-wishes`。

**故障定位**

1. 用户截图里的「插画读取失败，点此重试」与 v4.1 的生成按钮文案一致。检查时线上 `/live/` 与本地修改前的 v4.2 逐字节一致，v4.2 已换用单景图片，失败时会直接回到「绘制星轨」。旧页面仍可能留在微信或浏览器缓存中。
2. 从本次测试网络（LAX 节点）访问八个 `scene-*.webp` 均返回 200、`image/webp`，文件 SHA-256 前 12 位与文件名一致。两个旧图集地址却都返回 200、`text/html`，正文大小为 421,964 字节，响应含 `max-age=31536000, immutable`。Pages 对缺失路径回退到 HTML，旧 Worker 仅按文件名设置一年缓存，导致图片无法解码。尚未在报告问题的用户设备或大陆运营商网络上复测。
3. 本地 `server.py` 也只允许旧图集路径，导致 v4.2 在本地获取单景图片时返回 404。

**修复与验证**

- 从 `../新年初值/年度卡片v4.2/新年星轨手札_八景版.html` 原样提取 `art/atlas-0-de37d0d8b713.webp` 和 `art/atlas-1-070af89e4424.webp`，分别为 326,782 和 261,032 字节。保留旧地址兼容已打开的页面。新页面只请求用到的单景图，每张 10,258–25,850 字节，沿用原 WebP 和 JPEG 导出质量。移除了大屏也会触发的首页图片预加载。
- `_worker.js` 检查响应类型，插画路径返回非 WebP 或字体路径返回 HTML 时改为 404 和 `no-store`。HTML 用 `no-cache` 要求重新验证，带哈希的有效插画仍缓存一年。`server.py` 同时接受两类图片地址。
- `newyear.html` 的 `loadArt` 按场景复用请求，验证 512×768 尺寸，每次限时 4 秒，失败后用 `?retry=1` 自动重试一次。`createCard` 最多等插画和字体 2.2 秒，随后继续绘制。插画未到时用本地渐变星空，保留个性化星轨、文字、隐私选择和保存功能。动画结束前加载成功会自动用原图导出，否则可在结果页补载插画。补载只重绘，不再提交投票。加载时修改选择或返回会使旧操作失效。
- 用 `startIndex` 替换重复的索引表，已逐项核对 8 × 3 × 432 个值。HTML 原始大小由 421,964 降至 372,988 字节，Node gzip 默认参数下由 182,146 降至 159,357 字节。该数字仅含 HTML，图片和字体单独传输。
- 本地用独立 Edge 和临时 SQLite 测试了八种主题、图片错误返回 HTML、503、慢响应、首次超时后成功、加载后离线、切换隐私、恢复插画、修改选择、投票去重及大屏。每个主题取一组选词，在相同浏览器和字体、插画均加载成功的条件下，修复前后的 8 组 JPEG 导出数据 URL 的 SHA-256 均一致。Worker 模拟测试覆盖 10 张图片的哈希和缓存头、缺失资源的 HTML 回退与页面重新验证。

**实际发布与线上复测**

- 通过已授权的 Pages API 上传 23 个独立资源并验证没有缺失哈希。用 `cf pages deployments create` 提交 26 条资源路径和 `_worker.js`，先部署预览分支再发布到 `main`。预览刚上线时部分请求短暂返回 404，随后版本和分支两个预览地址均通过 31 项检查。
- 生产首轮检查有 29 项通过，两张旧图集仍命中旧 HTML。用 `cf cache purge` 精确刷新主域及 www 下的两个旧图集地址。刷新后主域连续两轮、www 一轮均为 31/31。检查覆盖 3 个入口跳转、4 个页面地址、词云 GET、缺失图片 404、10 张 WebP 和 12 个字体文件。核对了页面及静态文件字节、内容类型、缓存头。空对象 POST 到 `/api` 返回 400，GET 返回 200 和 112 个词频。
- 在独立 Edge 浏览器中以 390×844 手机视口打开正式域名，生成了 1008×1792 海报，验证了保存弹窗和 JPEG 下载链接、八种主题渲染及大屏读取。阻断插画请求后可生成星空版，解除阻断后成功补图。测试期间浏览器在本地拦截了模拟投票 POST，未向正式 D1 写入测试票，成功写入和改票去重在本地临时库验证。测试网络经过 LAX 节点，尚未实测大陆微信或不同运营商网络，也未执行高并发压测。

**后续复核方法**

1. 按下方清单一次发布页面、Worker、10 张 WebP 和 12 个字体文件。确认生产项目仍绑定原 D1。对每个 `/art/` 链接执行 GET，核对 MIME、文件大小和哈希，再请求一个不存在的图片路径，确认 404 和 `no-store`。只看 HTTP 200 无法发现本次故障。
2. 如果旧浏览器已缓存错误响应，发布后可从带新查询参数的入口 `https://pkuphymedia.com/live/?v=20261226` 重新进入。旧页面中未提交的选择需要重选。
3. 本地运行 `python server.py`，打开 `/live/`，在浏览器开发者工具阻断 `*/art/*` 并禁用缓存。选择回望词和 5–8 个愿望，生成并保存星空版。解除阻断后点击加载原插画，确认画面恢复且网络面板只有一次投票 POST。最后在大陆微信内置浏览器用移动网络和 Wi-Fi 分别复测。

---

## Preview and deployment

Run `python server.py` and open `http://127.0.0.1:8027/live/` to try the participant flow with a local SQLite database. `/screen/` reads the same local totals, and `/newyear.html` runs the standalone preview. For a single-file copy that you can open directly without a server, use the original HTML under `../新年初值/年度卡片v4.3/`.

Map `newyear.html` to `/index.html`, `/live/index.html`, `/screen/index.html`, and `/newyear.html`. Submit `_worker.js` as the Pages Worker and keep the existing `DB` binding for voting. The Pages manifest contains only the four HTML paths. Upload `art/`, `fonts/` and `data/` files separately to Bitiful. See the [Pages Direct Upload API](https://developers.cloudflare.com/pages/configuration/api/).

## Static assets and performance

### v5.1 CDN 配置与发布

本次同步了 v5.1 原稿的首页、选词页和过渡页排版，更新了「不被定义」及两项愿望的文案。投票沿用原编号和 `/api/v43`，已有票数随原位置显示新版文案。

1. 将下表两份字体直接上传到缤纷云 CDN 对应源桶的 `newyear-2027/` 目录。保留完整文件名，使用 `font/woff2`。源桶路径中无需增加 `fonts/` 一层。保留旧哈希文件，供缓存页面及回滚版本读取。
2. 确认 CDN 的 HTTPS 匿名读取可用。响应中的 `Access-Control-Allow-Origin` 应为 `*`，或按请求返回活动页面的来源。验证主域 `https://pkuphymedia.com`、`https://www.pkuphymedia.com` 和实际使用的 Cloudflare 预览域。使用现有加速域名 `video.wjsphy.top`，沿用其 DNS、HTTPS 和大陆节点配置。
3. 从公开 URL 下载两个文件，确认返回 200 和 `font/woff2`，并用 SHA-256 和仓库源文件逐字节校验。文件名末尾 12 位是 SHA-256 前缀。验证完成后，按上节的四个 HTML 路径发布 Cloudflare Pages，并带上 Worker。
4. 在手机视口关闭缓存，检查首页标题和「不被定义」的字形一致，进入选词页确认「赚到第一桶金」渲染完整，再生成手札。检查左上角使用霞鹜文楷 Lite。可在开发者工具临时阻断标题字体，确认页面提示重试，并在解除阻断后能出图。测试正式环境时用拦截或模拟投票 POST 的方式避免写入测试票。

| 本次新增 CDN 对象 | 大小 | 用途 |
| --- | ---: | --- |
| [home-fa2ee4ddeb10.woff2](fonts/home-fa2ee4ddeb10.woff2) | 34,448 B | 首页标题、引导语和 18 个关键词 |
| [noto-serif-sc-v51-4088fc08d254.woff2](fonts/noto-serif-sc-v51-4088fc08d254.woff2) | 251,228 B | 选词、过渡页、海报正文和大屏 |

两个公开地址都以 `https://video.wjsphy.top/newyear-2027/` 加上文件名组成。海报左上角仍使用 CDN 上已有的 [霞鹜文楷 Lite](fonts/lxgw-wenkai-lite-scenes-871e656eae2f.woff2)，包含八个景名用字。海报寄语继续使用既有的 [300 字重子集](fonts/noto-serif-sc-verse-b9d190dd8ae2.woff2)。复用现有图片、Logo 和轨迹数据。

### v5.0 发布清单

5.0 已同步 `../新年初值/年度卡片v5.0/新年星轨手札_八景版.html` 的最新海报排版、分类名、愿望文案与寄语。152 个愿望的排序位置对应原有存储编号，旧票继续按该位置汇总。已改写的愿望在新版云图中使用新版文案。

请 CDN 管理员把下表四个文件直接上传到现有源桶的 `newyear-2027/` 目录，保留文件名。路径示例为 `https://video.wjsphy.top/newyear-2027/faculty-logo-ac881ee88c54.webp`。发布前验证这四个公开 URL 的状态为 200、内容哈希与仓库一致、媒体类型正确，并允许从活动域名跨域读取。Cloudflare 只发布 HTML 和 Worker。

| 对象文件名 | 类型 | 大小 |
| --- | --- | ---: |
| [faculty-logo-ac881ee88c54.webp](art/faculty-logo-ac881ee88c54.webp) | `image/webp` | 26,676 B |
| [lxgw-wenkai-lite-scenes-871e656eae2f.woff2](fonts/lxgw-wenkai-lite-scenes-871e656eae2f.woff2) | `font/woff2` | 4,560 B |
| [noto-serif-sc-v50-9925092bf74c.woff2](fonts/noto-serif-sc-v50-9925092bf74c.woff2) | `font/woff2` | 248,972 B |
| [noto-serif-sc-verse-b9d190dd8ae2.woff2](fonts/noto-serif-sc-verse-b9d190dd8ae2.woff2) | `font/woff2` | 42,344 B |

Logo 从原稿的 PNG 转为逐像素一致的无损 WebP。霞鹜文楷 Lite 1.530 子集包含八个景名用字，作为原稿系统楷体后的后备字体。思源宋体子集补齐新文案用字，300 字重文件包含寄语用字。字体许可在 `fonts/OFL-*.txt`。5.0 仍沿用 `/api/v43` 和原 D1，无需数据迁移。

旧预览 `a1157964-a997-46c5-87ba-6b694e51947e` 对应较早的 5.0 原稿。发布本次 GitHub 更新时，需重新生成 Cloudflare 预览并实测。

最新版已通过本地 Edge 手机视口测试，覆盖新文案、两种海报尺寸、八景导出、图片失败后恢复和云图读取。仓库内 16 个页面引用文件的哈希均已核对。

### v4.3 CDN 切换记录

Production deployment `69b9431c-7035-4315-ade2-63dab1c17630` uses the code from PR #1 (merge `b65cd2d`) plus the CDN-only asset routing described below. Cloudflare Pages received a single HTML object mapped to four URLs and the Worker. The release's 13 Bitiful assets were checked against the local files byte for byte, including their MIME types and cross-origin access.

The root serves the participant page directly. Its first script mounts the form while the browser receives the remaining inline code. The first step only loads the home font and first header. The second step loads the full font, second header and trajectory data. The big screen skips all artwork and trajectory data.

HTTPS pages load public assets directly from `https://video.wjsphy.top/newyear-2027/` by filename, with no directory prefixes. Local HTTP uses the checked-in copies. The API uses the page origin.

- Upload changed files to the CDN before publishing HTML. Use the first 12 hex characters of the file's SHA-256 in its name. Allow anonymous cross-origin GET requests for these public files so that fonts, data and canvas export work. Keep old hashes available for cached clients.
- The trajectory file holds 10,368 little-endian signed int32 XYZ triples (124,416 bytes). Update the fetch integrity digest if replacing it. A first-time visitor needs connectivity to the CDN until this file has loaded. On failure, drawing can be retried without losing selections or submitting a vote.
- The headers are WebP exports (quality 0.93) of the v4.3 header canvases. The home font is a subset of the full variable font. Refresh it when adding first-screen text.
- To verify a release, inspect the resource hosts on a cold visit to `/` and generate and save a poster. Block WebP requests to test the gradient sky and the option to restore an illustration. Block the trajectory file on a fresh visit to check the retry state. Use local SQLite or mock voting requests when testing against a shared database.

Mainland edge service requires [Cloudflare Enterprise and China Network](https://developers.cloudflare.com/china-network/get-started/).
