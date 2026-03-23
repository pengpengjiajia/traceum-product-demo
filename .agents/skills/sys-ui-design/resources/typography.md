# 字体

> 字体 = 语气。Serif 仪式，System 效率，Mono 精确。

## 决策

```
命名/觉知？ → NotoSerifSC_700Bold
精确数字？  → Menlo / monospace
其他一切   → 系统字体（不设 fontFamily）
```

## 字号 7 级

| 级 | px | 字重 | 用途 |
|---|---|---|---|
| h1 | 28 | 800–900 | 页面大标题 |
| h2 | 20 | 700–800 | 区域标题 |
| h3 | 16 | 600–700 | Section 标题 |
| body | 15 | 400–600 | 正文 |
| caption | 13 | 500 | 描述/分组标题 |
| micro | 11 | 500–600 | 时间戳/badge |
| mini | 10 | 600–700 | 指针药丸 |

## 数字排版

- 所有数字：`fontVariant: ['tabular-nums']`
- 大标题：`letterSpacing: -0.5 ~ -1`
- 微文字：`letterSpacing: 0.2 ~ 0.5`
