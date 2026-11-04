import { useMemo, useRef, useState } from "react"
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronUpIcon,
  ChevronsUpDownIcon,
  DownloadIcon,
  EllipsisIcon,
  ListChecksIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
} from "@/components/ui/table"

import { COLUMNS, exportCsv, mockRows, type ColumnKey, type PersonRow } from "./data"
import { RecordDrawer } from "./record-drawer"

type SortState = { key: ColumnKey; dir: "asc" | "desc" } | null

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100]

/** 单元格统一不透明底色：sticky 列横向滚动时不透出下层内容 */
const CELL_BASE = "border-b border-border bg-background"
/** 行悬浮 / 选中态（配合 tr 上的 group/row 与 data-selected） */
const CELL_STATE = "group-hover/row:bg-accent group-data-[selected]/row:bg-muted"

/* ---------- 表头行内搜索 ---------- */

/** 表头搜索输入框（展开态）：隐藏列名占满表头，有值时失焦不折叠 */
function HeaderSearchInput({
  title,
  value,
  onChange,
  onClear,
  onCollapse,
}: {
  title: string
  value: string
  onChange: (v: string) => void
  /** 清空关键词并收起 */
  onClear: () => void
  /** 仅空值时收起 */
  onCollapse: () => void
}) {
  return (
    <div
      className="flex min-w-0 flex-1 items-center gap-0.5"
      onClick={(e) => e.stopPropagation()}
    >
      <Input
        autoFocus
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => {
          if (!value.trim()) onCollapse()
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.blur()
        }}
        placeholder={`搜索${title}`}
        className="h-6 w-full min-w-0 text-xs"
      />
      <button
        type="button"
        title="清空并关闭"
        onClick={onClear}
        className="flex size-6 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-accent"
      >
        <XIcon className="size-3.5" />
        <span className="sr-only">清空并关闭搜索</span>
      </button>
    </div>
  )
}

/** 表头搜索图标（收起态）：有过滤条件时高亮 + 小圆点 */
function HeaderSearchTrigger({
  title,
  value,
  disabled,
  onOpen,
}: {
  title: string
  value: string
  disabled: boolean
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      title="搜索"
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation()
        onOpen()
      }}
      className={cn(
        "relative flex size-6 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-40",
        value && "text-primary"
      )}
    >
      <SearchIcon className="size-3.5" />
      {value && (
        <span className="absolute top-0.5 right-0.5 size-1.5 rounded-full bg-primary" />
      )}
      <span className="sr-only">搜索{title}</span>
    </button>
  )
}

/* ---------- 底部分页 ---------- */

function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number
  totalPages: number
  onChange: (p: number) => void
}) {
  const items = useMemo<(number | "…")[]>(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1)
    }
    const pages = [page - 1, page, page + 1].filter(
      (p) => p >= 2 && p <= totalPages - 1
    )
    const list: (number | "…")[] = [1]
    if ((pages[0] ?? 2) > 2) list.push("…")
    list.push(...pages)
    if ((pages[pages.length - 1] ?? totalPages - 1) < totalPages - 1) {
      list.push("…")
    }
    list.push(totalPages)
    return list
  }, [page, totalPages])

  return (
    <nav className="flex items-center gap-1" aria-label="分页">
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeftIcon />
        <span className="sr-only">上一页</span>
      </Button>
      {items.map((item, i) =>
        item === "…" ? (
          <span key={`ellipsis-${i}`} className="px-1 text-xs text-muted-foreground">
            …
          </span>
        ) : (
          <Button
            key={item}
            variant={item === page ? "secondary" : "ghost"}
            size="icon-sm"
            aria-current={item === page ? "page" : undefined}
            onClick={() => onChange(item)}
          >
            {item}
          </Button>
        )
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRightIcon />
        <span className="sr-only">下一页</span>
      </Button>
    </nav>
  )
}

/* ---------- 超级表格 ---------- */

/**
 * 超级表格：表头行内搜索（多列交集）、表头点击排序、首列 pin、
 * 分页、行内 "..." 操作、批量选择删除、新增/编辑右抽屉与 CSV 导出。
 */
export function SuperTable() {
  const [rows, setRows] = useState<PersonRow[]>(() => mockRows())
  const [filters, setFilters] = useState<Partial<Record<ColumnKey, string>>>({})
  const [activeSearchKey, setActiveSearchKey] = useState<ColumnKey | null>(null)
  const [sort, setSort] = useState<SortState>(null)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [batchMode, setBatchMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set())
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingRow, setEditingRow] = useState<PersonRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{
    ids: string[]
    label: string
  } | null>(null)

  const tableRef = useRef<HTMLDivElement>(null)

  /* --- 派生数据：过滤 -> 排序 -> 分页 --- */

  const filtered = useMemo(
    () =>
      rows.filter((row) =>
        COLUMNS.every((col) => {
          const q = (filters[col.key] ?? "").trim().toLowerCase()
          return !q || String(row[col.key]).toLowerCase().includes(q)
        })
      ),
    [rows, filters]
  )

  const sorted = useMemo(() => {
    if (!sort) return filtered
    const dir = sort.dir === "asc" ? 1 : -1
    return [...filtered].sort((a, b) =>
      String(a[sort.key]).localeCompare(String(b[sort.key]), "zh") * dir
    )
  }, [filtered, sort])

  const total = sorted.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  // 过滤 / 改每页条数后页码可能越界，渲染时收敛
  const safePage = Math.min(page, totalPages)
  const pageRows = useMemo(
    () => sorted.slice((safePage - 1) * pageSize, safePage * pageSize),
    [sorted, safePage, pageSize]
  )

  const hasFilter = COLUMNS.some((col) => (filters[col.key] ?? "").trim())
  const allPageSelected =
    pageRows.length > 0 && pageRows.every((r) => selectedIds.has(r.id))
  const somePageSelected = pageRows.some((r) => selectedIds.has(r.id))
  const colCount = COLUMNS.length + 1 + (batchMode ? 1 : 0)

  /* --- 搜索 / 排序 --- */

  const setFilter = (key: ColumnKey, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }))
    setPage(1)
  }

  const clearFilter = (key: ColumnKey) => {
    setFilter(key, "")
    setActiveSearchKey(null)
  }

  const toggleSort = (key: ColumnKey) => {
    if (batchMode) return
    setSort((prev) => {
      if (prev?.key !== key) return { key, dir: "asc" }
      if (prev.dir === "asc") return { key, dir: "desc" }
      return null
    })
  }

  /* --- 分页 --- */

  const gotoPage = (p: number) => {
    setPage(Math.min(Math.max(1, p), totalPages))
    tableRef.current?.scrollIntoView({ block: "start" })
  }

  const changePageSize = (size: number) => {
    setPageSize(size)
    setPage(1)
  }

  /* --- 批量选择 --- */

  const toggleBatchMode = () => {
    setBatchMode((prev) => !prev)
    setSelectedIds(new Set())
    setActiveSearchKey(null)
  }

  const toggleRowSelection = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const togglePageSelection = (checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      for (const row of pageRows) {
        if (checked) next.add(row.id)
        else next.delete(row.id)
      }
      return next
    })
  }

  /* --- 新增 / 编辑 / 删除 --- */

  const openCreate = () => {
    setEditingRow(null)
    setDrawerOpen(true)
  }

  const openEdit = (row: PersonRow) => {
    setEditingRow(row)
    setDrawerOpen(true)
  }

  const submitRow = (row: PersonRow) => {
    setRows((prev) =>
      editingRow
        ? prev.map((r) => (r.id === row.id ? row : r))
        : [row, ...prev]
    )
    setDrawerOpen(false)
  }

  const confirmDelete = () => {
    if (!deleteTarget) return
    const ids = new Set(deleteTarget.ids)
    setRows((prev) => prev.filter((r) => !ids.has(r.id)))
    setDeleteTarget(null)
    if (batchMode) {
      setBatchMode(false)
      setSelectedIds(new Set())
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* 页头 */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">超级表格</h1>
        <p className="text-sm text-muted-foreground">
          表头行内搜索（多列交集）、点击排序、首列固定、分页跳转、行内操作、批量删除与
          CSV 导出。
        </p>
      </div>

      {/* 工具栏 */}
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={openCreate}>
          <PlusIcon />
          新增
        </Button>
        <Button
          variant="outline"
          disabled={total === 0}
          onClick={() => exportCsv(sorted)}
        >
          <DownloadIcon />
          导出 CSV
        </Button>
        <Button
          variant={batchMode ? "secondary" : "outline"}
          aria-pressed={batchMode}
          onClick={toggleBatchMode}
        >
          {batchMode ? <XIcon /> : <ListChecksIcon />}
          {batchMode ? "退出批量" : "批量选择"}
        </Button>
        {batchMode && (
          <>
            <span className="text-xs text-muted-foreground">
              已选 {selectedIds.size} 条 · 批量选择中，搜索与排序已锁定
            </span>
            <Button
              variant="destructive"
              disabled={selectedIds.size === 0}
              onClick={() =>
                setDeleteTarget({
                  ids: [...selectedIds],
                  label: `选中的 ${selectedIds.size} 条记录`,
                })
              }
            >
              <Trash2Icon />
              删除（{selectedIds.size}）
            </Button>
          </>
        )}
      </div>

      {/* 表格 */}
      <div ref={tableRef} className="overflow-hidden rounded-xl border bg-background">
        <Table className="min-w-[1240px] border-separate border-spacing-0">
          <thead>
            <tr>
              {batchMode && (
                <TableHead className="sticky left-0 z-20 w-12 border-r border-b border-border bg-muted px-3">
                  <Checkbox
                    checked={allPageSelected}
                    indeterminate={somePageSelected && !allPageSelected}
                    onCheckedChange={(checked) =>
                      togglePageSelection(checked === true)
                    }
                    aria-label="全选本页"
                  />
                </TableHead>
              )}
              {COLUMNS.map((col) => {
                const dir = sort && sort.key === col.key ? sort.dir : undefined
                // 展开条件：正在输入，或已有过滤关键词（此时失焦也保持展开）
                const searchOpen =
                  col.searchable &&
                  !batchMode &&
                  ((filters[col.key] ?? "").trim() !== "" ||
                    activeSearchKey === col.key)
                return (
                  <TableHead
                    key={col.key}
                    style={{ width: col.width }}
                    aria-sort={
                      dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none"
                    }
                    onClick={() => toggleSort(col.key)}
                    className={cn(
                      "border-b border-border bg-muted",
                      col.key === "name" &&
                        "sticky z-20 border-r border-border font-medium",
                      col.key === "name" && (batchMode ? "left-12" : "left-0"),
                      !batchMode && "cursor-pointer select-none"
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-1">
                      {/* 搜索在左：收起态为图标，展开态为输入框（隐藏列名腾空间），排序图标始终在右 */}
                      {col.searchable &&
                        (searchOpen ? (
                          <HeaderSearchInput
                            title={col.title}
                            value={filters[col.key] ?? ""}
                            onChange={(v) => setFilter(col.key, v)}
                            onClear={() => clearFilter(col.key)}
                            onCollapse={() => setActiveSearchKey(null)}
                          />
                        ) : (
                          <HeaderSearchTrigger
                            title={col.title}
                            value={filters[col.key] ?? ""}
                            disabled={batchMode}
                            onOpen={() => setActiveSearchKey(col.key)}
                          />
                        ))}
                      {!searchOpen && (
                        <span className={cn(batchMode && "opacity-60")}>
                          {col.title}
                        </span>
                      )}
                      <span
                        className={cn(
                          "ml-auto flex shrink-0",
                          batchMode && "opacity-40"
                        )}
                      >
                        {dir === "asc" ? (
                          <ChevronUpIcon className="size-3.5" />
                        ) : dir === "desc" ? (
                          <ChevronDownIcon className="size-3.5" />
                        ) : (
                          <ChevronsUpDownIcon className="size-3.5 text-muted-foreground/60" />
                        )}
                      </span>
                    </div>
                  </TableHead>
                )
              })}
              <TableHead className="w-16 border-b border-border bg-muted text-center">
                操作
              </TableHead>
            </tr>
          </thead>
          <TableBody>
            {pageRows.length === 0 ? (
              <tr>
                <TableCell
                  colSpan={colCount}
                  className="bg-background p-10 text-center text-muted-foreground"
                >
                  {hasFilter ? "没有匹配的数据，试试调整搜索条件" : "暂无数据"}
                </TableCell>
              </tr>
            ) : (
              pageRows.map((row) => {
                const selected = batchMode && selectedIds.has(row.id)
                return (
                  <tr
                    key={row.id}
                    data-selected={selected || undefined}
                    className="group/row"
                  >
                    {batchMode && (
                      <TableCell
                        className={cn(
                          CELL_BASE,
                          CELL_STATE,
                          "sticky left-0 z-10 w-12 px-3"
                        )}
                      >
                        <Checkbox
                          checked={selected}
                          onCheckedChange={(checked) =>
                            toggleRowSelection(row.id, checked === true)
                          }
                          aria-label={`选择 ${row.name}`}
                        />
                      </TableCell>
                    )}
                    {COLUMNS.map((col) => (
                      <TableCell
                        key={col.key}
                        className={cn(
                          CELL_BASE,
                          CELL_STATE,
                          col.key === "name" &&
                            "sticky z-10 border-r border-border font-medium",
                          col.key === "name" && (batchMode ? "left-12" : "left-0"),
                          col.key === "createdAt" && "tabular-nums",
                          col.key === "email" && "text-muted-foreground"
                        )}
                      >
                        {row[col.key]}
                      </TableCell>
                    ))}
                    <TableCell
                      className={cn(CELL_BASE, CELL_STATE, "w-16 text-center")}
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              disabled={batchMode}
                              aria-label="行操作"
                            />
                          }
                        >
                          <EllipsisIcon />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEdit(row)}>
                            <PencilIcon />
                            编辑
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() =>
                              setDeleteTarget({
                                ids: [row.id],
                                label: `「${row.name}」这条记录`,
                              })
                            }
                          >
                            <Trash2Icon />
                            删除
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </tr>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* 底部：统计 + 每页条数 + 页码 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          共 {total} 条{hasFilter ? `（筛选自 ${rows.length} 条）` : ""}
        </p>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <Select
              value={String(pageSize)}
              onValueChange={(v) => changePageSize(Number(v))}
            >
              <SelectTrigger size="sm" className="w-18" aria-label="每页条数">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n} 条/页
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Pagination page={safePage} totalPages={totalPages} onChange={gotoPage} />
        </div>
      </div>

      {/* 新增 / 编辑右抽屉 */}
      <RecordDrawer
        open={drawerOpen}
        row={editingRow}
        onClose={() => setDrawerOpen(false)}
        onSubmit={submitRow}
      />

      {/* 删除确认弹窗（单行 / 批量共用） */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认删除</DialogTitle>
            <DialogDescription>
              确定要删除{deleteTarget?.label ?? ""}吗？删除后不可恢复。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              取消
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              删除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
