import { useCallback, useEffect, useMemo, useState } from "react"

import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

import { createMockBackend } from "./mock"
import type { PhotoItem } from "./mock"
import { VirtualScroll as VirtualScrollCore } from "./virtual-scroll"
import type { VirtualMode } from "./use-virtual-window"

export function VirtualScroll() {
  return (
    <div className="flex h-full min-h-[480px] flex-col gap-4">
      <header className="shrink-0">
        <h1 className="text-2xl font-semibold tracking-tight">虚拟滚动</h1>
        <p className="text-sm text-muted-foreground">
          固定格子 + 自制滚动条的滑动窗口：滚动只平移窗口起点、替换格子内容；数据按页（100
          条）缓存补齐，滚动本身不发请求。支持滚轮 / 拖拽（防抖提交）/ 键盘 / 点击轨道翻页。
        </p>
      </header>
      <div className="flex min-h-0 flex-1 gap-4">
        <DemoPanel title="竖向 1×n" mode="vertical" total={1_000_000} className="w-64 shrink-0" />
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <DemoPanel title="横向 m×1" mode="horizontal" total={500} className="h-32 shrink-0" />
          <DemoPanel title="阵列 x×y" mode="grid" total={1_000_000} className="min-h-0 flex-1" />
        </div>
      </div>
    </div>
  )
}

interface DemoPanelProps {
  title: string
  mode: VirtualMode
  total: number
  className?: string
}

function DemoPanel({ title, mode, total: size, className }: DemoPanelProps) {
  const backend = useMemo(() => createMockBackend(size), [size])
  const [total, setTotal] = useState<number | null>(null)
  const [range, setRange] = useState<[number, number]>([0, 0])
  const [stats, setStats] = useState({ requests: 0, fetched: 0 })

  useEffect(() => {
    let alive = true
    backend.getTotal().then((t) => {
      if (alive) setTotal(t)
    })
    return () => {
      alive = false
    }
  }, [backend])

  const fetchRange = useCallback(
    async (start: number, count: number) => {
      const items = await backend.fetchRange(start, count)
      setStats((s) => ({ requests: s.requests + 1, fetched: s.fetched + items.length }))
      return items
    },
    [backend]
  )

  const renderItem = useCallback(
    (item: PhotoItem | undefined) =>
      item ? <PhotoCard item={item} mode={mode} /> : <Skeleton className="h-full w-full rounded-md" />,
    [mode]
  )

  const onRangeChange = useCallback(
    (start: number, end: number) =>
      setRange((prev) => (prev[0] === start && prev[1] === end ? prev : [start, end])),
    []
  )

  return (
    <section className={cn("flex min-h-0 flex-col gap-2", className)}>
      <div className="flex shrink-0 items-baseline justify-between gap-2">
        <h2 className="text-sm font-medium">{title}</h2>
        <p className="text-xs text-muted-foreground">
          窗口 {range[1] > 0 ? `${range[0] + 1}–${range[1]}` : "–"} · 请求 {stats.requests} 次 · 已加载{" "}
          {stats.fetched} 项
        </p>
      </div>
      <div className="min-h-0 flex-1 rounded-xl border bg-card p-2">
        {total === null ? (
          <Skeleton className="h-full w-full rounded-lg" />
        ) : (
          <VirtualScrollCore
            mode={mode}
            total={total}
            fetchRange={fetchRange}
            renderItem={renderItem}
            onRangeChange={onRangeChange}
          />
        )}
      </div>
    </section>
  )
}

function PhotoCard({ item, mode }: { item: PhotoItem; mode: VirtualMode }) {
  const style = { backgroundColor: `hsl(${item.hue} 60% 72%)` }
  if (mode === "vertical") {
    return (
      <div className="flex h-full items-center gap-2 rounded-md px-2 hover:bg-accent">
        <span className="size-8 shrink-0 rounded" style={style} />
        <span className="truncate text-sm">{item.name}</span>
        <span className="ml-auto shrink-0 text-xs text-muted-foreground">#{item.id}</span>
      </div>
    )
  }
  return (
    <div className="relative h-full w-full rounded-md" style={style}>
      <span className="absolute bottom-1 left-1 rounded bg-black/45 px-1 text-[10px] leading-4 text-white">
        #{item.id}
      </span>
    </div>
  )
}
