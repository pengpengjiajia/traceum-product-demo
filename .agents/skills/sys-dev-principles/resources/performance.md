# 性能优化铁律

## 🔴 渲染性能

```
✅ 渲染函数（renderItem/renderAction）→ useCallback
✅ JSX 内 .filter()/.reduce()/.map() 计算 → useMemo 预算
✅ 传给 React.memo 子组件的回调 → useCallback 稳定引用
✅ IIFE {(() => { ... })()} → 提取到 useMemo 或子组件
✅ overlay/modal 的 onClose/onComplete → useCallback 而非内联箭头
✅ 物理弹簧触控 → 使用 Bounceable 组件（自带 useNativeDriver）
❌ 避免 TouchableOpacity → 廉价透明度闪烁
❌ 内联 async 回调（onPress={async () => {...}}）→ 提取 handleXxx
❌ 传 new Object/Array 字面量给 memo 子组件
❌ 内联 style={{}} 传给 memo 子组件（每帧新引用破坏 memo）
```

## 🔴 异步与数据查询

```
✅ 多个独立 DB 查询 → Promise.all 并行（绝不串行 await）
✅ 循环中的 Array.find() → 预构建 Map，用 Map.get() O(1)
✅ Navigation focus listener → 加时间戳节流（≤3s 跳过）
✅ 全量加载只取一条 → 新增按条件查询的 DB 函数
✅ useMemo 中的 EMA / reduce 计算 → 确保依赖项精确
❌ handleFullRefresh 中 7 个串行 await（应 Promise.all）
❌ plans.find() 在循环中（O(N×M) → Map 预构建 O(N)）
❌ NavigationFocus 每次切 Tab 全量重加载（应节流）
```

## 文件大小红线

| 类型 | 建议 | 最大 | 强制拆分 |
|------|------|------|----------|
| Screen（简单） | 400 | 500 | 拆组件 + Hook |
| Screen（复杂） | 600 | 800 | styles/modals/hooks 已分离 |
| Component | 250 | 350 | 拆子组件 |
| Hook（简单） | 150 | 200 | 按职责拆 |
| Hook（聚合状态机） | 300 | 500 | 已是最终拆分形态 |
| **任何文件 > 1000 行 → 必须立即拆分** |||

> **已知大 Hook**（聚合状态机，目前不需要拆分）：
> - `useActionDetail.ts`（已拆出 helpers/types）— 行动详情全状态
> - `useDaseinData.js` (~500行) — 当下页全数据加载
> - `useOverlayGesture.js` (~400行) — 图谱/设置下拉手势
> - `useActionDurationScrub.js` (~170行) — 行动时长拖动记录

## 拆分信号

- `{/* --- Section --- */}` 注释分隔 → 拆组件
- 超过 3 个 `useState` 服务同一子功能 → 拆 Hook
- 一段 JSX 超过 40 行可独立 → 拆子组件
- 两处出现类似代码 → 抽取共用
