---
title: "从视频抽帧到 OCR 结果"
date: 2025-01-25
summary: "毕设日记里的一张清单，从视频抽帧、裁剪 PPT 区域到 OCR 识别和保存 JSON。"
tags: [碎碎念, OCR]
cover:
  song:
    title: "I See the Door"
    artist: "The Verve"
    album: "On Your Own"
  kind: pipeline
  colorA: "#1a1208"
  colorB: "#c98a2b"
  seed: 27
---

### 进行整合

- [x] 把识别出来的PPT区域图像给裁剪出来，然后丢给OCR来识别
- [x] 完成自己模型的脚本使用，很成功，可以识别出来，在ocr项目下的test脚本中。
- [x] 完成检测模型、推理模型的进一步配置，可以识别指定文件夹下的数据
- [x] 完成了视频的抽帧-》检测裁剪图像-》识别裁剪图像-》存入json文件
- [ ] 调用大模型进行分类
