---
title: "Redis 的 Pub/Sub 漏了消息会怎样"
date: 2026-05-15T09:59:30+08:00
summary: "发布者、频道、订阅者，以及没有持久化和重试时会发生什么。"
tags: [碎碎念, Redis]
cover:
  song:
    title: "Falling in Love Again (feat. May Patcharapong & Mong Kridsana)"
    artist: "Jack Thammarat / May Patcharapong / Mong Kridsana"
    album: "Still on the Way"
  kind: release
  colorA: "#101418"
  colorB: "#3d7d5c"
  seed: 34
---

### Pub/Sub

三个核心

- 发布者
- 频道
- 订阅者

缺点：

- 不会持久化
- 没有重试
- 消息会永久丢失
