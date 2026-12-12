---
title: "一个工作流里的多个 LLM，各自记住什么"
date: 2025-09-30T17:29:41+08:00
summary: "当一个工作流里有多个 LLM，中间节点能否拥有自己的记忆？"
tags: [碎碎念, Agent]
cover:
  song:
    title: "Rebel Paradise"
    artist: "Common Saints"
    album: "Cinema 3000"
  kind: release
  colorA: "#101418"
  colorB: "#3d7d5c"
  seed: 30
---

### 多LLM和多Memory协同

#### 局部记忆的缺失

目前的记忆都是全局的，必须是得由最终LLM输出了，才能得到一个回复作为记忆，中间的LLM实际上是缺失记忆的，所以缺失的这一部分也应该利用起来，既每一个LLM的输入和输出都应该作为当前LLM的记忆。

#### 动态Router转发

一个单独携带Memory的LLM充当Router，根据记忆的不同，所分发到下游的LLM也就不同
