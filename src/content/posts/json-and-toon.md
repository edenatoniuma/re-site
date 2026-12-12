---
title: "我为什么没有把 JSON 换成 TOON"
date: 2026-05-15T09:59:30+08:00
summary: "把同一组用户记录写成 JSON 和 TOON，再算一算接入时多出来的转换工作。"
tags: [碎碎念, LLM]
cover:
  song:
    title: "Bleeding"
    artist: "Dionnysuss"
    album: "Bleeding"
  kind: pipeline
  colorA: "#1a1208"
  colorB: "#c98a2b"
  seed: 31
---

### TOON

面向LLM输入的新型结构化数据，减少JSON所占用的token数量

```json
{
  "users": [
    { "id": 1, "name": "Alice", "role": "admin" },
    { "id": 2, "name": "Bob", "role": "user" }
  ]
}
```

```toon
users[2]{id,name,role}:
  1,Alice,admin
  2,Bob,user
```

user：键名

[2]：数组长度

{id, name, role}： 列名

每行就是一个记录

#### 结论

没啥用，除非你重新训练一个用大量TOON数据结构出来的LLM，否者没啥用，还要中间件对TOON进行encode、decode处理。
