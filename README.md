# Ziang Wu · 研究笔记与日常

[首页](https://ziangwu-77.github.io/) · [写文章](https://ziangwu-77.github.io/write/) · [记日记](https://ziangwu-77.github.io/write/?kind=journal) · [四周专题](https://ziangwu-77.github.io/reading/) · [归档](https://ziangwu-77.github.io/archive/) · [部署记录](https://github.com/ZiangWu-77/ZiangWu-77.github.io/actions)

## 在线写作

从右上角的笔形图标进入。日记允许省略标题，同一天可写多篇。选择现有分类或直接输入新分类，标签用逗号分隔。选择关联问题后，文章会出现在专题相应位置。已发布文章可从单篇的「编辑」或写作页的下拉菜单打开，更新时保留原链接。

在写作页点「登录 GitHub」，打开 GitHub 的细粒度令牌创建页。选择 **Only select repositories**，只选 **ZiangWu-77.github.io**。Repository permissions 只需要 **Contents → Read and write** 及自动添加的 **Metadata → Read-only**。设置有效期并生成，在写作页的密码框中粘贴。请勿将令牌放入文章、仓库、聊天或网址。登录会核对账号，只有 ZiangWu-77 可以发布。仓库范围由 GitHub 上创建令牌时的选择决定。

默认凭据只在当前页面内存中。可选用独立的本机口令加密保存，换浏览器需重新登录。退出会移除本地密文。需要吊销访问时前往 [GitHub 令牌设置](https://github.com/settings/personal-access-tokens)。浏览器本地草稿为明文，不跨设备，请定期下载 Markdown。

点击「发布」后，浏览器通过 GitHub Contents API 把单篇 Markdown 提交到 main 的 posts 目录。网站会在构建后自动更新。若提示版本冲突，先下载草稿，再对照最新版本手动合并。GitHub 公开仓库的每次提交都可见。不要提交私人记录，即使文件头写了 draft。

## 公式

行内用 `$x_t$` 或 `\(x_t\)`。另起一行的 `$$...$$`、`\[...\]`、`equation` 自动编号。`align` 和 `gather` 逐行编号，`aligned` 放在块内共用一个编号。星号环境、`\notag`、`\nonumber` 关闭编号。`\tag{A.1}` 自定义编号。用 `\label{eq:name}` 命名，`\eqref{eq:name}` 和 `\ref{eq:name}` 在同篇文章内生成可跳转的引用，可以先引用后定义。预览和发布共用 KaTeX。

## 本地写作

用 Node.js 22 或更新版本，运行 `npm install`、`npm run dev`，访问 [本地预览](http://127.0.0.1:4321/)。首次手工发文请新建 `posts/`，把下载的 Markdown 或自己写的文件放在其中。文件名使用小写字母、数字及连字符。文章模板如下。

```markdown
---
title: '为什么求 Score 时可以绕过配分函数 $Z(\theta)$？'
date: 2026-12-16
kind: article
category: 数学推导
topic: score
tags: [生成模型, 分数匹配]
---

## 直觉

## 推导

## 容易漏掉的条件
```

日记设置 `kind: journal`，不关联专题时删除 `topic`。图片放入 `assets/`，用 `/assets/name.png` 引用。预设分类见 `catalog.mjs`，专题见 `reading.mjs`。

在本地工作前运行 `git pull --ff-only` 同步网页端提交。提交前运行 `npm test && npm run build`。GitHub Actions 在推送到 main 后发布 dist。
