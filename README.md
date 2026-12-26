# 私人中文阅读站

本项目在本机提供两个独立的文章首页，收录 2026 年 6 月 26 日至 12 月 26 日发布的 551 个页面。它是个人阅读工具，与两家公司没有隶属关系。

## 打开

在 Mac 上双击「启动阅读站.command」。也可以进入项目目录后运行以下命令。阅读服务仅需 Python 3.9 或更高版本的标准库。

```sh
python3 -B app.py --open
```

- [Anthropic 新闻与研究](http://127.0.0.1:8765/#anthropic) 收录 149 篇。
- [OpenAI 最新消息](http://127.0.0.1:8765/#openai) 收录 402 篇。
- [Anthropic 已完成的中文直译](http://127.0.0.1:8765/#anthropic?view=ready) 和 [OpenAI 已完成的中文直译](http://127.0.0.1:8765/#openai?view=ready) 会按实际进度显示。

按 `Command + K` 搜索两家文章。可以按月份、栏目、专题筛选，或在网格与列表之间切换。每篇译文可调字号、收藏和接续阅读。收藏及阅读位置只保存在当前浏览器中。端口冲突时可追加 `--port 8766`。在启动窗口按 `Control + C` 关闭服务。

## 资料和版本

目录 [data/articles.json](data/articles.json) 包含发布日期、中英文标题、来源网址及可用的原站中文链接。OpenAI 采用[新闻订阅](https://openai.com/news/rss.xml)，剔除一个报名表。Anthropic 核对[新闻](https://www.anthropic.com/news)、[研究](https://www.anthropic.com/research)、[工程](https://www.anthropic.com/engineering)、[研究院](https://www.anthropic.com/institute)、[对齐博客](https://alignment.anthropic.com/)和[站点地图](https://www.anthropic.com/sitemap.xml)。采用发表日期，站点地图的修改时间不作为筛选依据。两家公司各自发布的相同声明按各自网址保留。目录包含原页本身只有一段介绍的演示、案例和公告，不包括全部产品文档、第三方论文库、播客和所有关联子站。

标题和正文由子代理阅读英文逐段直译。不会调用机器翻译服务。每一篇的状态都按照实际完成的段落数判定。未完成的原页不会被标成中文全文。原站中文只在跳转链接中提供，链接可能随原站重定向。正文为阅读版，图表布局、视频、部分脚注、动态内容、外链附件和交互功能请在对应原页核对。两个首页按各自网站风格设计，使用本机绘制的独立封面。

仓库保存阅读程序、网址目录与已经整篇完成的中文译稿快照。网页原件、英文原稿、未完成的工作稿、下载缓存及个人数据留在本机，不随 Git 同步。只在本地阅读，不要公开部署。原文权益归相应作者所有。

## 从空目录恢复英文对照

直接运行即可查看已保存的中文快照。如需在新电脑上恢复英文对照和原文搜索，可用以下命令下载目录中的英文原页。此操作会访问来源网站。页面改变可能导致新旧段落不再对应，程序会标记段落数变化的页面。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -B scripts/originals.py
python3 -B scripts/check.py
```

本机工作目录中，`scripts/edit.py` 用于按序读英文段落和录入逐段译文。它只校验顺序、对齐和完整性。运行 `python3 -B scripts/check.py --snapshot` 可更新已译完的快照。默认不提交、不推送。若需运行浏览器测试，另在虚拟环境安装 Playwright，并用已安装的 Chrome 运行 `scripts/test_browser.py`。
