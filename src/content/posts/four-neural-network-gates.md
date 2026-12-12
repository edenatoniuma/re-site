---
title: "用一张表记住四种门"
date: 2026-05-15T09:59:30+08:00
summary: "遗忘门、输入门、输出门和更新门，各自控制哪一部分信息。"
tags: [碎碎念, 深度学习]
cover:
  song:
    title: "Leave It All Behind"
    artist: "Favours!"
    album: "Leave It All Behind"
  kind: tenant
  colorA: "#0f1414"
  colorB: "#2f6f73"
  seed: 32
---

门的本质都是用一个0到1的向量，去控制某些信息流动的比例

| 门            | 控制什么         |
| ------------- | ---------------- |
| 遗忘门        | 旧记忆保留多少   |
| 输入门        | 新信息写入多少   |
| 输出门        | 记忆暴露多少     |
| 更新门（GRU） | 新旧状态混合比例 |
