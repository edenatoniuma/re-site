# RAISE EXCEPTION

付超俊的个人网站：博客 + 前端交互实验存档。
Astro 静态站点，部署在 Cloudflare Workers（静态资源托管）。

线上地址：https://re.raise-exception.com/

## 结构

```text
src/pages/index.astro            首页：头部字符场 + 最新文章 + 侧栏
src/pages/blog/index.astro       文章列表（按标签 / 归档筛选）
src/pages/blog/[slug].astro      文章详情（标题 + 元信息 + ASCII 封面 + 正文 + 目录）
src/pages/demos/index.astro      实验室画廊（网格 + 标签筛选）
src/pages/demos/<slug>.astro     React demo 页面
src/pages/about.astro            关于：名片、数字、经历、联系方式
src/pages/404.astro              404
src/pages/rss.xml.js             RSS
src/layouts/Base.astro           导航、页脚、样式与脚本入口
src/layouts/DemoLayout.astro     demo 页面的外壳
src/components/Entry.astro       文章列表项
src/components/Side.astro        侧栏：关于 / 标签 / 归档 / 订阅 / 实验室
src/content/posts/*.md           文章：标题、日期、摘要、标签、封面配置
src/content/demos/*.md           画廊条目：标题、年份、标签、备注
src/scripts/ascii.ts             头部字符场与文章封面的 ASCII 渲染（ascii-fx）
src/styles/global.css            设计变量与全部页面样式
public/llms.txt                  给 AI 爬虫的站点说明
```

## 特效

全站只有 `ascii-fx` 一个特效库，两处挂载：

| 位置 | 挂载点 | 图源 |
| :--- | :--- | :--- |
| 首页头部 | `.masthead-fx[data-fx="hero"]` | RE 字母标，与 `public/favicon.svg` 同一套几何，画在 2400×600 画布上 |
| 文章封面 | `.cover-fx[data-fx="cover"]` | 代码按 `cover.kind` 画出的示意图，1600×900 |

- 字符层是 `z-index: -1`，上面盖着容器自己的盒子，所以 `ascii.ts` 把容器上的
  `pointermove` / `pointerup` / `pointerleave` 转发给 canvas，指针划过时字符会绕开。
- 没有 WebGL2 时 ascii-fx 自己退回 Canvas2D；渲染抛错时只打一条 `console.warn`，
  容器自己的 CSS 渐变就是兜底。
- `prefers-reduced-motion: reduce` 下 ascii-fx 不做指针交互，CSS 过渡与动画也全部关掉。
- 列表页的缩略图是静态 CSS 渐变，不挂实时渲染；每个页面最多一个 ascii-fx 上下文。

字符集只能用最暗字符是空格的那几套（`classic` / `standard` / `blocks` / `minimal`），
`binary` 会把整块填满。

## 新增一篇文章

在 `src/content/posts/` 下加一个 md 文件：

```md
---
title: 标题
date: 2026-12-06
summary: 一句话摘要
tags: [Agent, 可观测性]
project: ShopChief
draft: false
cover:
  kind: trace        # trace | release | pipeline | tenant
  colorA: "#141110"
  colorB: "#e2562b"
  seed: 3
---

正文。
```

`cover.kind` 决定封面画出哪种示意图，`seed` 决定随机细节，`colorA` / `colorB` 是底色和强调色。
`draft: true` 会在列表和详情页显示「草稿」标记。
标签会自动出现在列表页和侧栏的筛选里。

## 新增一个 demo

1. 写组件 `src/components/demos/MyDemo.tsx`，样式放 `src/styles/demos/my-demo.css` 并在组件里 import。
2. 建页面 `src/pages/demos/my-demo.astro`：
   ```astro
   ---
   import DemoLayout from '../../layouts/DemoLayout.astro';
   import MyDemo from '../../components/demos/MyDemo.tsx';
   ---
   <DemoLayout title="我的收藏">
     <MyDemo client:load />
   </DemoLayout>
   ```
3. 在 `src/content/demos/` 下加条目：
   ```md
   ---
   title: 我的收藏
   year: 2026
   tags: [React, 交互]
   order: 6
   ---
   ```

URL 和条目 slug 必须一致：`/demos/my-demo/`。画廊卡片里的缩略图是 `/demos/<slug>/` 的实时 iframe，不是截图。

## 命令

| 命令                        | 作用                              |
| :-------------------------- | :-------------------------------- |
| `npm run dev`               | 本地开发 `localhost:4321`         |
| `npx astro dev --background` | 后台启动开发服务器，`astro dev stop` 停止 |
| `npm run build`             | 构建到 `dist/`                    |
| `npm run deploy`            | 本地构建并手动发布到 Cloudflare   |

推送到 `main` 会由 Cloudflare Workers Builds 自动构建部署；`npm run deploy` 仍然可以手动发布。
