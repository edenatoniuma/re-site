---
title: 多租户 Agent 平台：租户隔离、权限和版本恢复
date: 2026-08-22
summary: 在云通达参与多租户 AI Agent 管理平台的后端开发，负责租户隔离、RBAC 与 API Key 鉴权、Agent 从草稿到发布的版本流程，以及运行时热更新。
tags: [后端, Agent, 多租户]
project: 云通达
draft: false
cover:
  song:
    title: "Jóhannsson: Flight From The City"
    artist: "Jóhann Jóhannsson / Yuki Numata Resnick"
    album: "Orphée"
  kind: tenant
  colorA: "#0f1414"
  colorB: "#2f6f73"
  seed: 5
---

在云通达参与的是一个多租户 AI Agent 管理平台的后端。技术栈是 FastAPI、SQLAlchemy、PostgreSQL、Redis 和 LangGraph。平台上有多个组织，每个组织有自己的成员、Agent 和数据。

多租户 Agent 平台比多租户 SaaS 难一点的地方在于：Agent 是会执行动作的。SaaS 的租户隔离做到「数据不互相看到」就够了，Agent 平台还得做到「A 租户的 Agent 不能调用 B 租户的工具」。

## 租户隔离

隔离要贯穿三层：

- **数据层**：每条查询都带租户标识，租户之间的数据在数据库层面就分开。
- **应用层**：请求进来先确定租户上下文，后续所有操作都在这个上下文里。
- **Agent 层**：Agent 运行时能访问的工具、数据源都限定在所属租户内。

只做数据层是不够的——Agent 的工具调用会绕过应用层的假设，直接读写资源。

## RBAC 与 API Key 鉴权

成员之间的权限用 RBAC 管：谁可以创建 Agent、谁可以发布、谁只能看。

对外的 API Key 鉴权是另一套：API Key 代表的是程序化的调用方，它绑定的作用域比用户角色更窄，通常只允许访问特定 Agent 的特定操作。两套鉴权共存时，比较容易出错的是它们的边界——比如一个 API Key 能不能触发需要人工确认的操作。

## Agent 的版本：草稿 → 发布 → 恢复

Agent 的配置（提示词、工具、参数）不能直接改线上正在跑的那个。流程是：

1. 在草稿里改。
2. 发布，草稿变成一个不可变的版本。
3. 出问题时恢复到上一个版本。

版本恢复在 Agent 场景里比在普通配置里更重要：一次提示词改动可能让一个 Agent 的行为完全变样，而线上正在跑的对话不会立刻告诉你它变差了。有了版本，就能立刻退回。

## 运行时热更新

已发布的 Agent 在运行时更新配置不需要重启服务。这要求 Agent 的配置在运行时是可替换的，而不是在进程启动时读一次就固定——前者是热更新，后者只是「改了要重启」。
