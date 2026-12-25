# 虚拟滚动 VirtualScroll

面向百万级数据的滑动窗口组件：DOM 只保留一屏固定格子，滚动 = 平移窗口起点并替换格子内容。
自制滚动条而非原生滚动——规避浏览器元素高度上限（Chrome ≈3355 万 px，100 万张 × 200px 即超限）。

路由 `/virtual-scroll`，三模式演示：左 `vertical`（1×n）、右上 `horizontal`（m×1）、右下 `grid`（x×y）。

## 文件

| 文件 | 职责 |
| --- | --- |
| `virtual-scroll.tsx` | 组件本体：格子网格（CSS Grid 1fr 填充）+ 滚动条 + 对外 props |
| `use-virtual-window.ts` | 窗口状态机（reducer）：ResizeObserver 测行列、滚轮换算、键盘、行夹取 |
| `page-cache.ts` | 分页缓存（纯 TS）：缺页请求、在途去重、失败重试、窗口外 LRU 淘汰 |
| `scrollbar.tsx` | 自制滚动条：独立 gutter 不遮挡格子；拖拽 thumb 实时跟随 + 内容防抖提交、轨道点击翻页、位置气泡 |
| `mock.ts` | 模拟后端 `getTotal` / `fetchRange`，延迟 + 抖动 |

## 关键约定

- **滚动单位是"行"**：vertical 一行一条，horizontal 一列一条，grid 一行 = 列数条；窗口起点按行对齐（`firstLine × itemsPerLine`）。
- **滚动与取数分离**：滚轮 / 键盘 / 拖拽只提交窗口起点（reducer），永不直接发请求；取数由缓存层按页（默认 100 条）触发，在途页天然去重——快速滚动不会产生请求风暴。
- **拖拽防抖**：thumb 与位置气泡实时跟随，内容等停止 150ms（`debounceMs`）后一次性提交；松手立即提交。
- **滚动条占独立 gutter**：flex 布局与格子分行/分列，不遮挡内容；轨道 8px + 间隔 8px（`SCROLLBAR_GUTTER`），grid 测列数时从宽度扣除；内容不足时轨道保留但透明、隐藏滑块，避免布局抖动。
- **resize 锚定**：列数变化时用首格索引换算新行首，内容不跳动；行数随容器高度增减（如 1×5 → 1×4）。
- **滚轮换算**：按物理像素累积（50px/行，兼容触控板小步距与 Firefox 行模式），React onWheel 是 passive，须原生监听才能 `preventDefault`。
- **useSyncExternalStore 快照**：`getRange` 用 lastRange 记忆保证快照身份稳定，仅数据到达（bump）才失效重算——React Compiler 下必须如此，否则缓存就绪不触发重渲染。

## 取舍

- 内容按行跳动、无平滑滚动；快速滚动时格子短暂显示占位（加载态），属设计内代价。
- 格子数由容器尺寸 `floor` 得出，CSS Grid 用 1fr 吸收剩余空间，单元格实际尺寸略小于 `cellSize` 参考值。
