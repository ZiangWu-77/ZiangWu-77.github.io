# Ziang Wu · 研究笔记

[博客](https://ziangwu-77.github.io/) · [写笔记](https://ziangwu-77.github.io/write/) · [第一题](https://ziangwu-77.github.io/write/#score) · [部署记录](https://github.com/ZiangWu-77/ZiangWu-77.github.io/actions)

## 浏览器写作

选择题目或独立文章，写 Markdown，右侧预览公式。每个题目保留一份本机草稿，独立文章共用一个草稿位。浏览器数据可能丢失，请定期下载 Markdown。下载的文件既可备份，也能直接放入 `posts/` 提交。

点「复制并前往 GitHub」，把剪贴板里的全文粘贴到新文件编辑框。检查文件名及正文，提交到 `main`。已有文章请在仓库里编辑原文件，保留文件名即可保留文章地址。

## 本地写作

使用 Node.js 22 或更新版本。首次运行 `npm install`，再运行 `npm run dev`。访问 [本地博客](http://127.0.0.1:4321/) 或 [写作页](http://127.0.0.1:4321/write/)，修改源文件后刷新浏览器。主题和索引在 `reading.mjs`，样式在 `site.css`。

每篇文章一个 `posts/<slug>.md`，文件名用小写字母、数字和连字符。首次发文请新建 `posts` 文件夹。下方是第一题的文件头，正文由作者填写。日期改为实际发布日期。独立文章删掉 `topic` 一行即可。

```markdown
---
title: '为什么求 Score 时可以绕过配分函数 $Z(\theta)$？'
date: 2026-12-16
topic: score
tags: [生成模型, 分数匹配]
---

## 直觉

## 推导

## 容易漏掉的条件

## 和实验的联系
```

行内公式用 `$...$`，块公式上下各一行 `$$`。可使用 `\begin{aligned}`、`\end{aligned}` 和 `\tag{1}`。支持代码块、表格和 Markdown 图片，图片放入 `assets/`，路径写成 `/assets/name.png`。正文二、三级标题会自动生成侧边目录。相同标签的文章会相互推荐。

```sh
npm test && npm run build
git add posts/score.md
git commit -m "Add score note"
git push
```

GitHub Actions 构建后发布 `dist/`。本仓库公开，未公开材料请只留在本地 `drafts/` 目录。`draft: true` 只控制构建，不能隐藏已提交到公开仓库的源码。

