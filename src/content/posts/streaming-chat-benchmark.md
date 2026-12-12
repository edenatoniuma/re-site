---
title: "把同一组请求跑三遍，定位流式聊天的瓶颈"
date: 2026-06-02T15:32:36+08:00
summary: "同样的 200 个请求，供应商直连用了 16.52 秒，完整聊天接口用了 153.86 秒。三组对照记录了差距出现在哪一段。"
tags: [LangGraph, 可观测性]
cover:
  song:
    title: "梅雨"
    artist: "ゲシュタルト乙女 / 京英一"
    album: "梅雨"
  kind: trace
  colorA: "#141110"
  colorB: "#e2562b"
  seed: 21
---

## 脚本

- [asyncio_pressure_test.py](asyncio_pressure_test.py)：正式流式聊天接口压测脚本。
- [no_checkpointer_graph_server.py](no_checkpointer_graph_server.py)：无 LangGraph Postgres checkpointer 的对照压测服务。

`asyncio_pressure_test.py` 用于测试流式聊天接口，并记录四项延迟指标：

- `HTTP header latency`：收到响应头之前的耗时。
- `SSE first chunk latency`：收到第一个 SSE body chunk 之前的耗时。
- `First delta.content latency`：收到第一个真实模型文本 token 之前的耗时。
- `Full stream latency`：整个 SSE 流完成之前的耗时。

## 最终结论

当前性能瓶颈主要不在供应商 API，也不在 FastAPI/SSE 转发层，而在正式聊天链路里的 LangGraph 状态持久化路径。压测时的 PostgreSQL 监控显示，热点集中在 LangGraph Postgres checkpointer 相关表，且出现 `IO/WALSync` 等待；业务 `chat_session` / `chat_message` 表不是主要瓶颈。

最终对照结果：

| 链路 | 并发 | 总请求 | 总耗时 | 完成 RPS | 说明 |
| --- | ---: | ---: | ---: | ---: | --- |
| 供应商直连 | `10` | `200` | `16.52 s` | `12.11` | 只测供应商流式 API |
| 无 checkpoint 图 | `10` | `200` | `25.57 s` | `7.82` | 保留 LangGraph 编排和供应商调用，去掉 Postgres checkpointer、业务落库和长期记忆召回 |
| 正式接口 | `10` | `200` | `153.86 s` | `1.30` | 完整平台链路 |

从数据看：

- 供应商直连能力足够，`10` 并发 `200` 请求总耗时只有 `16.52 s`。
- 去掉 checkpointer 和业务落库后，LangGraph 链路总耗时为 `25.57 s`，比供应商直连慢，但仍在可接受范围。
- 正式接口总耗时为 `153.86 s`，吞吐降到 `1.30 RPS`，和前面 `10` 并发 `10` 请求的 `7.62 s` 基本吻合：`7.62 * 20 ≈ 152.4 s`。
- 因此，`100` 并发测试里的长延迟主要是平台内部持久化/状态链路排队放大，不是 100 个请求真正同时高效打到供应商。

服务器日志也说明 SSE 转发本身不是瓶颈：

- `first_stream_event -> first_sse_yield` 一直保持在 `2 ms - 9 ms` 左右。
- 延迟主要发生在后端收到第一个 LangGraph/模型流事件之前。
