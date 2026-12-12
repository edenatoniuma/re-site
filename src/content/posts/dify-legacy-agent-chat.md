---
title: "Dify 旧版 Agent Chat 的运行流程"
date: 2026-05-29T14:19:30+08:00
summary: "一份旧版 Dify Agent Chat 的源码阅读笔记，从请求入口、runner 选择一路读到工具执行和运行记录。"
tags: [Dify, Agent]
cover:
  song:
    title: "Nothing Compares 2 U"
    artist: "Prince"
    album: "Nothing Compares 2 U"
  kind: tenant
  colorA: "#0f1414"
  colorB: "#2f6f73"
  seed: 24
---

这份文档是 Dify 旧版 `agent_chat` 运行链路的源码阅读导览。
它覆盖的是 `api/core/app/apps/agent_chat` 和 `api/core/agent` 下的传统 Agent Chat 流程，
不包括 workflow 里的新版 `agent` 节点运行时。

## 范围

旧版 Agent Chat 主要看这些文件：

- `api/core/app/apps/agent_chat/app_generator.py`
- `api/core/app/apps/agent_chat/app_runner.py`
- `api/core/agent/base_agent_runner.py`
- `api/core/agent/fc_agent_runner.py`
- `api/core/agent/cot_agent_runner.py`
- `api/core/agent/cot_chat_agent_runner.py`
- `api/core/agent/cot_completion_agent_runner.py`

workflow agent 节点在 `api/core/workflow/nodes/agent/` 下，是另一套运行模型。

## 总体调用链

```text
HTTP controller / service layer
    -> AppGenerateService.generate(...)
        -> AgentChatAppGenerator.generate(...)
            -> 创建 / 加载 conversation
            -> 校验并转换 app config
            -> 解析上传文件
            -> 创建 AgentChatAppGenerateEntity
            -> 初始化 conversation + message 记录
            -> 创建 MessageBasedAppQueueManager
            -> 启动 worker thread
            -> 返回 SSE response generator

worker thread
    -> AgentChatAppGenerator._generate_worker(...)
        -> AgentChatAppRunner.run(...)
            -> 组织 prompt messages
            -> 加载 token-buffer conversation memory
            -> 执行 moderation / annotation shortcut / external data tools
            -> 选择 agent strategy
            -> 实例化 FunctionCallAgentRunner 或 COT runner
            -> runner.run(...)
            -> AppRunner._handle_invoke_result(...)
```

## 入口：AgentChatAppGenerator

文件：`api/core/app/apps/agent_chat/app_generator.py`

`AgentChatAppGenerator.generate()` 是旧版 Agent Chat 的应用层主入口。
这个模式只支持 streaming，不支持 blocking。

主要职责：

- 校验 `query`。
- 如果传入 `conversation_id`，加载已有 conversation。
- 加载并校验 app model config。
- 只允许 debugger 模式覆盖 model config。
- 通过 file access 层解析上传文件。
- 创建 `AgentChatAppGenerateEntity`。
- 初始化 conversation 和 message 记录。
- 创建 `MessageBasedAppQueueManager`。
- 保留 Flask context 后启动 `_generate_worker()` 新线程。
- 把 queue response 转成最终 streaming response。

真正的 Agent 执行不在请求线程里完成。请求线程返回一个 stream，
stream 从 queue manager 消费 worker 发布出来的事件。

## 应用执行器：AgentChatAppRunner

文件：`api/core/app/apps/agent_chat/app_runner.py`

`AgentChatAppRunner.run()` 负责在选择具体 Agent runner 前准备这一轮请求。

主流程：

1. 加载 `App` 记录和请求输入。
2. 如果是已有 conversation，创建 `TokenBufferMemory`。
3. 根据 prompt template、inputs、files、query、memory 组织 prompt messages。
4. 执行敏感词 moderation。
5. 尝试 annotation reply 快捷回复；如果命中，直接输出并结束。
6. 从 external data tools 填充变量。
7. external data 填充后重新组织 prompt messages。
8. 执行 hosting moderation。
9. 解析配置中的 agent。
10. 创建 `ModelInstance`。
11. 检查 model schema。如果模型支持 tool calling，把 strategy 切到 `FUNCTION_CALLING`。
12. 选择具体 runner：
    - `FunctionCallAgentRunner`
    - `CotChatAgentRunner`
    - `CotCompletionAgentRunner`
13. 执行 runner，并把结果交给 `_handle_invoke_result()`。

strategy 选择依赖模型能力。支持 tool call 的 chat model 会走 function-calling runner。

## 基类：BaseAgentRunner

文件：`api/core/agent/base_agent_runner.py`

`BaseAgentRunner` 给 function-calling 和 COT 两类策略提供公共能力。

重要职责：

- 初始化 Dify agent callback handler。
- 把 dataset retriever 构造成 Agent 可用工具。
- 把配置里的 agent tools 转成 model-runtime tool schema。
- 把 dataset retriever tools 转成 model-runtime tool schema。
- 持久化 `MessageAgentThought`。
- 更新 agent thought：
  - thought 文本
  - tool name
  - tool input
  - observation
  - answer
  - tool metadata
  - message files
  - LLM usage 和 cost
- 从历史 `Message` 和 `MessageAgentThought` 重建 Agent 历史。
- 把历史 tool calls 和 observations 重新转换成 prompt messages。

这层是运行时 Agent step 和 Dify 持久化会话历史之间的桥。

## Function Calling Runner

文件：`api/core/agent/fc_agent_runner.py`

`FunctionCallAgentRunner.run()` 实现阻塞式工具调用循环。

简化后的循环：

```text
初始化 tools
iteration = 1

while 模型仍然请求工具 且 iteration <= max_iteration:
    创建 MessageAgentThought
    组织 prompt messages
    携带 tool schemas 调用 LLM
    stream 或收集 LLM 输出
    从模型输出里提取 tool calls
    保存 thought 和 tool-call 请求

    如果达到最大迭代次数且模型仍然请求工具：
        抛出 AgentMaxIterationError

    for each tool call:
        通过 ToolEngine.agent_invoke(...) 执行工具
        发布工具生成的文件
        把 tool observation 追加到当前 prompt context

    保存 observations 和 tool metadata 到 MessageAgentThought
    更新 runtime tool schemas
    iteration += 1

发布 QueueMessageEndEvent
```

特点：

- 工具调用在 Agent loop 内同步阻塞执行。
- 是否调用工具由模型是否输出 tool calls 决定。
- 工具 observation 会被追加回 prompt context。
- 没有 tool calls 或达到最大迭代次数后循环结束。
- 最后一轮会移除 tools，再调用一次模型。

## COT Runners

文件：

- `api/core/agent/cot_agent_runner.py`
- `api/core/agent/cot_chat_agent_runner.py`
- `api/core/agent/cot_completion_agent_runner.py`

COT 路径是更老的文本协议策略。它会提示模型输出包含 action 和 action input 的结构化文本，
Dify 再解析这些文本来判断是否调用工具。

相比 function calling，这条路径更脆弱，因为正确性依赖模型严格遵循预期文本格式。
如果模型输出格式不符合预期，解析可能失败，或者异常中间内容可能进入后续 conversation context。

## 工具执行：ToolEngine

文件：`api/core/tools/tool_engine.py`

Agent 工具通过 `ToolEngine.agent_invoke()` 执行。

主要行为：

- 标准化 tool parameters。
- 触发 `on_tool_start`。
- 调用工具。
- 转换工具输出消息。
- 把工具生成的文件持久化成 message files。
- 把工具输出转成适合 LLM 阅读的纯文本 observation。
- 触发 `on_tool_end`。
- 返回：
  - plain text observation
  - message file ids
  - `ToolInvokeMeta`

工具错误会被转换成文本 observation 和 metadata，Agent loop 可以继续执行，
再由模型决定下一步怎么处理。

## 持久化运行记录

旧版 Agent Chat 会持久化几类运行记录：

- `Conversation`
- `Message`
- `MessageAgentThought`
- `MessageFile`

其中 `MessageAgentThought` 是关键的 Agent step 记录。它保存每一轮迭代中的模型输出、
tool call metadata、tool input、observation、usage、cost 和 files。

## 重要限制

- Function-calling 工具在 Agent loop 内阻塞执行。
- 工具是否被调用依赖模型输出；如果模型没有输出 tool calls，就不会调用工具。
- COT 策略依赖解析模型文本，稳定性更弱。
- Agent step 记录会通过 `organize_agent_history()` 混回 conversation history，
  所以异常或噪声较大的中间内容可能影响后续 prompt。
- 这条链路和新版 workflow graph runtime 是分离的，不使用 workflow node 级别的执行控制。

## 建议源码阅读顺序

1. `api/core/app/apps/agent_chat/app_generator.py`
2. `api/core/app/apps/agent_chat/app_runner.py`
3. `api/core/agent/base_agent_runner.py`
4. `api/core/agent/fc_agent_runner.py`
5. `api/core/tools/tool_engine.py`
6. `api/core/agent/cot_agent_runner.py`
7. `api/core/agent/cot_chat_agent_runner.py`
8. `api/core/agent/cot_completion_agent_runner.py`
