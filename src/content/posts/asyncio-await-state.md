---
title: "在每个 await 点检查共享状态"
date: 2026-05-15T09:59:30+08:00
summary: "在每个 await 点问自己：如果现在切换到另一个协程，共享状态还一致吗？"
tags: [碎碎念, Python]
cover:
  song:
    title: "Tears"
    artist: "X JAPAN"
    album: "DAHLIA"
  kind: trace
  colorA: "#141110"
  colorB: "#e2562b"
  seed: 29
---

协程只在await之间切换，两个await之间的代码是原子的，遇到并发问题时，找出所有的await点，在每个await点思考，如果此刻切换到另一个协程，状态是否会一致
