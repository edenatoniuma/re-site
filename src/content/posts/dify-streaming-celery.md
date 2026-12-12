---
title: "Dify 的流式回复怎样从 Celery 走到 SSE"
date: 2026-05-20T17:22:56+08:00
summary: "一次流式请求只启动一个 Celery 任务。沿着图执行线程、进程内队列和 Redis，追踪一个文本片段怎样抵达浏览器。"
tags: [Dify, Celery]
cover:
  song:
    title: "Space Monkey"
    artist: "Placebo"
    album: "Meds"
  kind: pipeline
  colorA: "#1a1208"
  colorB: "#c98a2b"
  seed: 23
---

这张图只描述 workflow / advanced-chat 的 streaming 场景，重点是说明：

- `.delay()` 只调用一次，用来启动一个 Celery task。
- `AppQueueManager` 是 Celery worker 进程内的内存队列，不是 Celery broker。
- Graph 执行线程往 `AppQueueManager` 放事件。
- 已经运行中的 Celery task 主线程从 `AppQueueManager` 读事件，并实时 publish 到 Redis topic。
- API 进程监听 Redis topic，再通过 SSE 返回给前端。

```mermaid
sequenceDiagram
    autonumber

    participant Browser as Frontend / Browser
    participant API as Dify API process
    participant Broker as Celery Broker
    participant CWorker as Celery Worker process
    participant Task as workflow_based_app_execution_task
    participant Queue as AppQueueManager<br/>in-memory queue.Queue
    participant Graph as Graph execution thread
    participant Plugin as plugin-daemon
    participant Redis as Redis response topic

    Browser->>API: Start streaming request
    API->>Redis: Subscribe response topic for workflow_run_id
    API->>Broker: workflow_based_app_execution_task.delay(payload)
    Note over API,Broker: .delay() happens once per streaming workflow run

    Broker->>CWorker: Deliver one Celery task message
    CWorker->>Task: Execute task(payload)

    Task->>Task: runner.run()
    Task->>Graph: Start local graph execution thread
    Task->>Queue: listen()
    Note over Task,Queue: Task main thread blocks on queue.get()<br/>and wakes up whenever a graph event is put

    Graph->>Graph: Execute workflow nodes
    Graph->>Plugin: HTTP streaming request for LLM/tool node
    Plugin-->>Graph: Stream chunk 1
    Graph->>Queue: publish QueueTextChunkEvent(chunk 1)
    Queue-->>Task: queue.get() returns chunk 1 event
    Task->>Redis: publish stream event chunk 1
    Redis-->>API: Deliver chunk 1 event
    API-->>Browser: SSE chunk 1

    Plugin-->>Graph: Stream chunk 2
    Graph->>Queue: publish QueueTextChunkEvent(chunk 2)
    Queue-->>Task: queue.get() returns chunk 2 event
    Task->>Redis: publish stream event chunk 2
    Redis-->>API: Deliver chunk 2 event
    API-->>Browser: SSE chunk 2

    Graph->>Queue: publish QueueWorkflowSucceededEvent / QueueStopEvent
    Queue-->>Task: queue.get() returns terminal event
    Task->>Redis: publish terminal stream event
    Redis-->>API: Deliver terminal event
    API-->>Browser: SSE terminal event

    Task-->>CWorker: Celery task finishes
```

## Mental Model

一次 streaming 请求里，Celery 只负责启动一个长期运行的后台 task。真正的实时性来自这个 task 内部的两个并发执行单元：

```text
Graph execution thread:
  plugin-daemon chunk -> AppQueueManager.put(event)

Celery task main thread:
  AppQueueManager.get() -> Redis topic publish -> API SSE
```

所以 `queue_manager.publish(...)` 不会再次调用 Celery task。它只是把事件放进内存队列；已经运行中的 Celery task 主线程正在等这个队列，一有事件就立刻转发到 Redis。
