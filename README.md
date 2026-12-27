# Lab Reader · 本地中文阅读站

[中文介绍](#中文介绍) · [English](#english) · [文章目录 / Catalog](data/articles.json)

在自己的电脑上读 AI 实验室的研究与工程复盘，也可以从哲学、科研方法、芯片设计和分布式系统等领域找对照文章。每篇都保留原文入口，能直接跳到选定的小节。

Read Chinese translations of research and engineering articles on your computer. Explore related work across eight disciplines, follow links to primary sources, and revisit saved articles without an account.

## 中文介绍

### 快速开始

安装 Python 3.9 或更高版本，然后在终端运行以下命令。只读中文快照无需安装第三方依赖。

```sh
git clone https://github.com/ILoveSV/lab-reader.git
cd lab-reader
python3 -B app.py --open
```

也可以在 GitHub 上选择 **Code → Download ZIP**，解压后进入项目目录。macOS 可以双击 `启动阅读站.command`。Windows 在项目目录运行 `py -3 -B app.py --open`。

启动后访问 [本地首页](http://127.0.0.1:8765/)。下面的本地链接需要阅读服务正在运行。端口冲突时用 `python3 -B app.py --port 8766 --open`，并把链接里的端口改成 8766。在终端按 `Ctrl+C` 关闭服务。

### 从哪里开始读

| 入口 | 内容与操作 |
| --- | --- |
| [Anthropic](http://127.0.0.1:8765/#anthropic) · [OpenAI](http://127.0.0.1:8765/#openai) · [Google](http://127.0.0.1:8765/#google) | 浏览新闻、研究、工程文章。Google 分 Research、DeepMind 和 Antigravity 三个栏目。 |
| [往期精选](http://127.0.0.1:8765/#classics) | 按多智能体、递归自我改进、日常开发、评测方法阅读，点「直达」进入重点小节。 |
| [跨领域选读](http://127.0.0.1:8765/#fields) | 从八个来源选文章，可按领域筛选或只看译文。页面列出来源介绍、官方文章库和对照文章。 |
| [阅读指南](http://127.0.0.1:8765/?guide=1#fields) · [我的收藏](http://127.0.0.1:8765/#saved) | 右下角随时打开。点文章中的「收藏」，再从站内列表重新打开。实心书签表示已收藏。 |

- 按 `⌘ K` 或 `Ctrl K` 搜索标题、作者、主题和本机已有的正文。搜索跨越所有来源。
- 点「阅读设置」调字号。原文缓存可用时，可切换中文、英文和逐段中英对照。目录与阅读进度支持长文续读。
- 初次使用跟随系统外观。点右下角的月亮或太阳切换夜间、日间主题。
- 「已译」表示已完成收录范围内的逐段翻译。「有删节」会标记缺段。「节选与导读」提供少量原句、译文和本站阅读提示。「仅目录」保留题名与网址。报告摘要、附录范围等在相关页面单独标注。

### 来源与版本

AI 实验室的目录覆盖 2026 年 6 月 26 日至 12 月 26 日，并另收早期代表文章。跨领域部分按主题选取，日期可早于这一时段。收录范围由 [文章目录](data/articles.json) 确定，未覆盖各机构的全部出版物。可从[收录说明](http://127.0.0.1:8765/#about)查看当前数量。

| 方向 | 官方来源 | 站内试读 |
| --- | --- | --- |
| AI 研究与工程 | [Anthropic](https://www.anthropic.com/research) · [OpenAI](https://openai.com/news/) · [Google Research](https://research.google/blog/) · [DeepMind](https://deepmind.google/blog/) · [Antigravity](https://antigravity.google/blog/) | [多智能体协作何时有效](http://127.0.0.1:8765/#read/f854e02452e197ae?p=16) |
| 科研方法 | [Center for Open Science](https://www.cos.io/) | [科研结果能否重复](http://127.0.0.1:8765/#fields?channel=cos) |
| 情报分析 | [Studies in Intelligence](https://www.cia.gov/resources/csi/studies-in-intelligence/) | [类比与溯因推理](http://127.0.0.1:8765/#fields?channel=intel) |
| 分布式系统 | [Amazon Builders’ Library](https://aws.amazon.com/builders-library/) | [重试、选主与负载控制](http://127.0.0.1:8765/#fields?channel=aws) |
| 企业管理 | [Amazon 股东信](https://www.aboutamazon.com/about-us/shareholder-letters) | [管理者的决策与复盘](http://127.0.0.1:8765/#fields?channel=amazon) |
| 哲学研究 | [Stanford Encyclopedia of Philosophy](https://plato.stanford.edu/) | [溯因推理与科学发现](http://127.0.0.1:8765/#fields?channel=sep) |
| 神经科学 | [HHMI Janelia](https://www.hhmi.org/research/janelia) | [连接组、神经活动与科研组织](http://127.0.0.1:8765/#fields?channel=janelia) |
| 集成电路 | [imec](https://www.imec-int.com/en/reading-room) | [晶体管设计与制造](http://127.0.0.1:8765/#fields?channel=imec) |
| 软件设计 | [The Go Blog](https://go.dev/blog/) | [语法、兼容性与编译器](http://127.0.0.1:8765/#fields?channel=go) |

译文由 AI 子代理阅读英文后逐段编写，没有调用独立的机器翻译服务。译文可能存在误差。部分交互图改为表格或文字，图内文字、代码、视频、书目和论文附件请对照原页。部分站点的日期采用正式发布日、期刊月份或词条的实质修订日。站内导读和配对由本项目整理。

### 本机数据与网络

仓库公开提供程序、目录、版面信息及中文译稿快照。服务只监听 `127.0.0.1`。默认情况下，收藏只记录文章编号，存放在 `private/favorites.json`，同一台电脑上连接同一服务的浏览器共用。旧版站内收藏在该浏览器首次打开新版时合并。主题、字号和阅读位置保存在浏览器中。`private/`、`.cache/` 与 `.venv/` 均由 Git 忽略。

中文快照可离线阅读。原站图片、媒体、外部链接及可选的英文恢复需要联网，访问时对方能看到网络请求。英文网页与提取的对照稿只缓存在本机。原站更新、访问限制或段落数改变可能导致部分英文对照不可用。恢复命令见下方。

本项目为独立阅读工具，与原作者和来源机构没有隶属或背书关系。文章、图片、商标等权利归各自权利人所有。仓库公开不代表第三方内容取得了再发布授权。

## English

### Run locally

Use Python 3.9 or later. Reading the bundled Chinese snapshots requires only the Python standard library.

```sh
git clone https://github.com/ILoveSV/lab-reader.git
cd lab-reader
python3 -B app.py --open
```

On Windows, use `py -3 -B app.py --open`. You can also download the ZIP from GitHub and run the command inside the extracted folder. Open [the local reader](http://127.0.0.1:8765/) after the server starts. Use `--port 8766` if the default port is occupied. Press `Ctrl+C` in the terminal to stop it.

### What you can do

- Browse [Anthropic](http://127.0.0.1:8765/#anthropic), [OpenAI](http://127.0.0.1:8765/#openai) and [Google](http://127.0.0.1:8765/#google) research and engineering articles. The main catalog covers June 26 through December 26, 2026, with [earlier selections](http://127.0.0.1:8765/#classics) grouped by topic.
- Open [cross-disciplinary reading](http://127.0.0.1:8765/#fields) for selected work on research methods, intelligence analysis, distributed systems, management, philosophy, neuroscience, semiconductor engineering and software design. The source table above links to all eight publishers.
- Use the reading guide, section links and paired articles. Press `⌘ K` or `Ctrl K` to search across titles, topics, authors and available local text.
- Change font size, switch between light and dark themes, resume reading and reopen articles from [Favorites](http://127.0.0.1:8765/#saved). With a matching English cache, switch between Chinese, English and paragraph-by-paragraph bilingual views.
- Check the status on each item. **已译** means translated within the stated scope, **有删节** marks omissions, **节选与导读** identifies a short translated excerpt with editorial notes, and **仅目录** means a title and source link. A translated abstract covers the abstract only.

### Content, privacy and limitations

AI agents translated the selected English text directly into Chinese. Translations may contain errors. Check the linked publication for exact wording, original charts, videos, code, references and attachments. The reader and editorial notes are independent of the publishers. The original rights holders retain their rights. Public repository access does not grant redistribution rights to third-party materials.

The local server binds to `127.0.0.1`. This repository includes the application, catalog, layout metadata and translated snapshots. Favorites are stored as article IDs in `private/favorites.json` and shared by browsers using the same local service. Reading positions and display preferences stay in the browser. Git ignores the favorites file, local source cache and virtual environment.

You can read saved Chinese text offline. Images, media, source links and optional English imports make requests to external hosts. English originals are local cache files. If a publisher changes a page, blocks access or changes the paragraph count, the parallel view may be unavailable.

## 可选操作 / Optional commands

**恢复英文对照 / Rebuild the English cache**

以下命令会批量访问目录中的来源网站，需有 `curl` 和网络连接。只读中文可以跳过。
This optional import uses `curl` to fetch source pages in bulk. Skip it for Chinese-only reading.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -B scripts/originals.py
python3 -B scripts/check.py
```

Windows 用户可将 `.venv/bin/python` 替换为 `.venv\Scripts\python.exe`。
On Windows, replace `.venv/bin/python` with `.venv\Scripts\python.exe`.

**测试 / Tests**

收藏测试使用独立临时目录。浏览器测试另需已安装的 Google Chrome 和 Playwright。
Favorites tests use a temporary directory. Browser tests additionally require Google Chrome and Playwright.

```sh
python3 -B scripts/test_favorites.py
.venv/bin/python -m pip install playwright
.venv/bin/python -B scripts/test_browser.py
```
