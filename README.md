# subtitle-lines · 字幕小工具

整理竖屏短视频字幕：按字数折行、标出过短 / 过长的条、去掉多余空行并重新编号。

**subtitle-lines** cleans SRT (or plain subtitle text) for vertical short-video layouts.

## 安装 / Install

```bash
npm install
npm run build
npm link   # 可选
```

或：

```bash
npx tsx src/cli.ts examples/sample.srt -o /tmp/out.srt
```

## 用法 / Usage

```bash
subtitle-lines input.srt -o cleaned.srt
subtitle-lines input.srt --max-chars 16 --min-ms 800 --max-ms 7000
subtitle-lines input.srt --flags-only
```

- 默认每行最多 **16** 个字符（适合中文竖屏）
- 默认告警：时长 &lt; 800ms 或 &gt; 7000ms
- 支持 SRT；无时间轴的纯文本会按段落生成占位时间

退出码：`0` 无告警；`1` 有时长告警（仍可写出结果）；`2` 用法 / 读写错误。

## 示例

输入见 `examples/sample.srt`。处理后会折开过长句，并在 stderr 打印时长告警。

## 开发

```bash
npm test
npm run build
```

## License

MIT © 2026 lihua
