---
title: "结构化输出失败以后，下一次重试该传什么"
date: 2026-05-15T09:59:30+08:00
summary: "一次本地结构化输出的排查笔记：把校验失败的位置写进下一轮输入。"
tags: [碎碎念, LLM]
cover:
  song:
    title: "赤と青"
    artist: "ROTH BART BARON"
    album: "赤と青"
  kind: trace
  colorA: "#141110"
  colorB: "#e2562b"
  seed: 33
---

### 随机化query防止KV Cache命中

本地部署LLM的时候，需要生成指定结构的JSON数据结构，在对output进行校验的时候，如果出错重试的同时，还命中了前缀缓存，就会导致死循环，只做重试是最基础的部分，还要加上修正指令，判断是哪层的JSON结构出错了，然后追加到现有的输入中，形成新的输入
