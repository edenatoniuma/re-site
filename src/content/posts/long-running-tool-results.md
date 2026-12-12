---
title: "长耗时工具返回以后，结果放哪里"
date: 2026-05-15T16:55:47+08:00
summary: "工具交给外部作业执行以后，用回调更新 checkpoint。结果的大小决定了哪些内容进入 State。"
tags: [碎碎念, LangGraph]
cover:
  song:
    title: "NAGISA MODERATO"
    artist: "高中正義"
    album: "THE MAN WITH THE GUITAR -recorded at LIVETERIA-"
  kind: release
  colorA: "#101418"
  colorB: "#3d7d5c"
  seed: 26
---

工具如果是长耗时任务，则不能在graph里面进行阻塞直到任务完成，引入外部作业，调用工具后立即返回工具状态，此时节点运行完毕，可以进行其他任务处理。外部作业框架在长耗时任务完成后，回调Command接口，传递thread_id进行一次调用，目的是更新checkpoint，保证在下一次用户与graph对话的时候，会知晓工具已经执行完毕。

对应工具结果的存储，又分两种情况

- 工具结果内容小，直接存储到state里面持久化
- 工具结果内容大，不存储state，而是与prompt一个逻辑，动态注入进行model node，生成关于这个工具的回复，到state里面持久化，同时将这个大的工具结果存储到其他表里面，作为后续的审计。
