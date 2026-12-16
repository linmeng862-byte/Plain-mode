# Plain mode

一个「官端风格」的聊天前端：他那一侧不出头像、不出气泡，正文直接铺开；思考收成一行摘要，工具调用收成「N steps」时间轴；回复末尾跟着一颗会动的小星星。

A quiet, official-style chat front end for talking with Claude — plain text on his side, a single grey bubble on yours, thinking folded into one line, tool calls folded into a timeline.

> 本仓库**只开源前端**。打开就能看：所有 `/api/*` 请求都被 `demo-api.js` 拦下，回的是编出来的演示数据，不连任何服务器、不需要登录。

## 快速开始

```bash
# 任意静态服务器都行
python3 -m http.server 8080
# 打开 http://localhost:8080/
```

手机上打开效果最好（按 iPhone 宽度设计）。在输入框里说「累」「做了饭」「看海」「睡了」会得到不同的演示回复，「看海」还会演示调用工具。

## 里面有什么

- **聊天**：官端排版、思考摘要、工具时间轴（点进去看每一步的参数和结果）、常驻操作栏、语音条、表情
- **抽屉**：在一起的天数、Diary / Moments / Books / Gallery / Mind / Notes / Search / Letters / MCP，以及 Calendar · Workplace · Memory · Usage · Settings
- **外观**：官端样式 / 气泡样式切换，多套配色，深色模式
- 原生 iOS 弹窗、灵动岛等需要原生壳的部分不在本仓库里；在浏览器里会自动退回网页版

## 接上你自己的后端

1. 删掉 `index.html` 顶部的 `<script src="demo-api.js"></script>`（和 `demo.css`）。
2. 按 `demo-api.js` 里登记的接口实现你的后端。最关键的是 `POST /api/chat`：返回 `text/event-stream`，事件有 `conversation` / `thinking` / `delta` / `tool_use` / `tool_result` / `usage` / `done`。
3. 其余接口（日历、用量、记忆、Moments、MCP、搜索……）的返回格式，都能在 `demo-api.js` 里照着看。

## 替换图标

回复末尾的小星星是逐帧图（`js/render.js` 里的 `CLAUDE_LOGO_SPRITES`），每帧 100×100、竖着排。想换成自己的图标，照同样的格式替换 `svg` 即可。

## 致谢

- 下指令 / 番茄钟的思路来自 **chai**。
- Markdown 渲染：[marked](https://github.com/markedjs/marked)。
- 衬线字体：Source Serif 4（SIL Open Font License）。

## 声明

这是个人开源项目，与 Anthropic 无关，也未获得其授权、认可或赞助。Claude 是 Anthropic 的商标。演示中的对话、记忆与数据均为虚构。

## License

MIT
