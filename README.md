# 私人中文阅读站

按原站发布日期收录 2026 年 6 月 26 日至 12 月 26 日的 708 个网址，另选 2022 年 8 月至 2026 年 6 月 25 日的 34 篇往期文章。共 742 条，552 篇已译且没有标记删节（含一份 Google 研究报告的官网摘要），42 篇标有删节，148 条仅收录标题和网址。仅供个人阅读，与三家公司没有隶属关系。

## 打开

在 Mac 上双击「启动阅读站.command」。也可以进入项目目录后运行以下命令。阅读服务仅需 Python 3.9 或更高版本的标准库。

```sh
python3 -B app.py --open
```

- [Anthropic 新闻](http://127.0.0.1:8765/#anthropic)、[研究](http://127.0.0.1:8765/#anthropic?section=research)、[工程](http://127.0.0.1:8765/#anthropic?section=engineering)及其他栏目合计 165 个网址，其中往期 15 篇。
- [OpenAI 新闻](http://127.0.0.1:8765/#openai)及各栏目合计 416 个网址，其中往期 12 篇。
- [Google 精选](http://127.0.0.1:8765/#google) 收录 [Research](http://127.0.0.1:8765/#google?channel=research)、[DeepMind](http://127.0.0.1:8765/#google?channel=deepmind)、[Antigravity](http://127.0.0.1:8765/#google?channel=antigravity) 三个栏目。154 条近半年文章和 7 篇往期精选。14 篇文章和一篇报告摘要已译完，另有 146 条仅译标题。默认展示可读译文。
- [Anthropic 中文直译](http://127.0.0.1:8765/#anthropic?view=ready) 和 [OpenAI 中文直译](http://127.0.0.1:8765/#openai?view=ready) 按实际完成的进度显示。

[打开夜间版](http://127.0.0.1:8765/?theme=dark#classics)或[日间版](http://127.0.0.1:8765/?theme=light#classics)。首次访问默认跟随系统外观。点右下角的月亮或太阳切换，选择会保存在当前浏览器，三个站点共用。阅读指南顶部也有开关。

[往期精选](http://127.0.0.1:8765/#classics)按[多智能体](http://127.0.0.1:8765/#classics?topic=agents)、[递归自我改进](http://127.0.0.1:8765/#classics?topic=rsi)、[日常开发](http://127.0.0.1:8765/#classics?topic=dev)和[评测方法](http://127.0.0.1:8765/#classics?topic=eval)分组。点标题读全文，点「直达」跳到推荐小节。选文和阅读理由由本站整理。两篇专题沿用 Anthropic 新闻页的标注日期。《Claude Code 诞生记》在新闻页标为 2 月 23 日，文末写明采访持续到 5 月。交易市场实验的新闻页标为 4 月 21 日，篇首展示的商品帖标为 4 月 24 日。

点右下角常驻的[阅读指南](http://127.0.0.1:8765/?guide=1#anthropic)可查看已译列表、按主题找文章、直达重点小节。进入文章后，指南会显示跳到正文、目录和阅读设置的入口。点右上角菜单即可切换网站，OpenAI 电脑版将鼠标移至导航栏时显示菜单。按 `Command + K` 或 `Ctrl + K` 搜索三家文章。点「阅读设置」可切换中文、英文、中英对照，调整字号或收藏。阅读位置保存在当前浏览器。端口冲突时可追加 `--port 8766`。在启动窗口按 `Control + C` 关闭服务。

在文章中点「收藏」，然后从右下角的[我的收藏](http://127.0.0.1:8765/#saved)打开三家文章，点实心书签取消。本站只在本机的 `private/favorites.json` 保存文章编号，已排除在 Git 之外。同一服务的不同浏览器共用。旧版本保存在网页本地存储的站内收藏，在该浏览器下次打开时自动合并。不会访问浏览器书签。

[新增 7 篇 Google 往期精选](http://127.0.0.1:8765/#classics?topic=new)。可对读 OpenAI [推出 SWE-bench Verified](http://127.0.0.1:8765/#read/10b59b402b80208a?p=28) 和 [复查评测用例](http://127.0.0.1:8765/#read/33e5e5bcd68981ac?p=19) 的两篇文章。两篇包含图表的 OpenAI 文章共用原站数据重绘了 7 张图。还可展开标注标准，或切换中英文。Anthropic 工具文章中 5 张截图旁的「本站图注」由本站对照原图补写。

## 资料和版本

目录 [data/articles.json](data/articles.json) 包含发布日期、中英文标题、来源网址及可用的原站中文链接。OpenAI 采用[新闻订阅](https://openai.com/news/rss.xml)，剔除一个报名表，并从[新闻页](https://openai.com/news/)和栏目补入两份部署安全系统卡。Anthropic 核对[新闻](https://www.anthropic.com/news)、[研究](https://www.anthropic.com/research)、[工程](https://www.anthropic.com/engineering)、[研究院](https://www.anthropic.com/institute)、[对齐博客](https://alignment.anthropic.com/)和[站点地图](https://www.anthropic.com/sitemap.xml)。站点地图的修改时间不作为筛选依据。原来两家公司各自发布的相同声明按各自网址保留。目录包含原页本身只有一段介绍的演示、案例和公告，不包括全部产品文档、第三方论文库、播客和所有关联子站。

Google 依据 [Google Research](https://research.google/blog/)、[Google DeepMind](https://deepmind.google/blog/)、[Antigravity](https://antigravity.google/blog/) 英文列表去重。DeepMind 的跨站稿件以链接目标页发布日期为准。目录只显示标题、日期、出处和原文链接。Google 的三套首页和文章页参考各官网排版，优先显示本站已译内容。代码优化文章的三张交互图以表格和步骤说明呈现。报告摘要链接到 arXiv 原文，论文附件和视频未翻译。

标题和正文由子代理阅读英文逐段直译。未使用机器翻译服务生成收录的译文。状态按实际完成的段落数判定，官方中文只在跳转链接中提供。正文为阅读版，表格、引文、分节标题和插图按原文顺序组织。有删节的文章在相应位置做标记，两个条目仅提供标题和网址。视频、动态演示、部分脚注和外链附件请在对应原页核对。

Anthropic 与 OpenAI 的首页参考同日两家官网的新闻页。图片从原站或其图片服务加载，浏览器会联系这些站点并暴露网络地址，不发送本地页面网址。断网仍能读本机中文正文。部分封面使用对应文章的社交分享图。火星车专题的轮播预告仅保留外观，不计入目录。特殊页面使用本地静态封面或排版，访谈提供文章和深色终端两种阅读样式。登录、产品试用、媒体和部分外部链接只保留外观。本站不接收账号、密码或支付信息。

仓库保存阅读程序、网址目录和已经整篇完成的中文译稿快照。图片不另行打包，原站图片网址和版面信息记录于 [data/pages.json](data/pages.json)。网页原件、英文原稿、未完成的工作稿、下载缓存及个人数据留在本机，不随 Git 同步。只在本地阅读，请勿公开部署。原文、图片和标志权益归相应作者或权利人所有。

## 恢复英文对照

直接运行即可查看已保存的中文快照。如需在新电脑上恢复英文对照和原文搜索，可用以下命令下载目录中的英文原页。此操作会访问来源网站。页面改变可能导致新旧段落不再对应，程序会标记段落数变化的页面。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -B scripts/originals.py
python3 -B scripts/check.py
```

本机工作目录中，`scripts/edit.py` 用于按序读英文段落和录入逐段译文。它只校验顺序、对齐和完整性。运行 `python3 -B scripts/check.py --snapshot` 可更新已译完的快照。默认不提交、不推送。运行 `python3 -B scripts/test_favorites.py` 可在临时目录中测试收藏接口。若需运行浏览器测试，另在虚拟环境安装 Playwright，并用已安装的 Chrome 运行 `scripts/test_browser.py`。
