import { useMemo, useState, type FormEvent } from "react"
import { CalendarPlusIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

import { getDayInfo, type DayInfo } from "./lunar"
import {
  KIND_META,
  SCHEDULE_KINDS,
  emptyForm,
  keyOf,
  mockSchedules,
  type ScheduleForm,
  type ScheduleItem,
} from "./schedule"

const WEEK_ZH = ["一", "二", "三", "四", "五", "六", "日"] as const
const WEEK_FULL_ZH = ["日", "一", "二", "三", "四", "五", "六"] as const
/** 每格最多直接展示的日程数，超出收进 "+N" 弹层 */
const MAX_VISIBLE = 4

/** 日程条（格子内单行 + 当日弹层内整行共用），点击打开日程详情弹窗 */
function EventChip({
  item,
  onClick,
  className,
}: {
  item: ScheduleItem
  onClick: () => void
  className?: string
}) {
  const meta = KIND_META[item.kind]
  const Icon = meta.icon
  return (
    <button
      type="button"
      onClick={onClick}
      title={item.time ? `${meta.label} ${item.time} · ${item.title}` : `${meta.label} · ${item.title}`}
      className={cn(
        "flex min-w-0 items-center gap-1 rounded border px-1 text-left text-[11px] leading-5 transition-opacity hover:opacity-75",
        meta.chip,
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {item.time && <span className="shrink-0 tabular-nums opacity-70">{item.time}</span>}
      <span className="truncate">{item.title}</span>
    </button>
  )
}

function DayCell({
  date,
  inMonth,
  info,
  events,
  onDetail,
}: {
  date: Date
  inMonth: boolean
  info: DayInfo
  events: ScheduleItem[]
  onDetail: (item: ScheduleItem) => void
}) {
  const [open, setOpen] = useState(false)
  const isToday = keyOf(date) === keyOf(new Date())
  const rest = info.holiday === "rest"
  const overflow = events.length - MAX_VISIBLE

  // 头行（日期数字 + 农历 + 休/班角标）；有日程时作为当日弹层触发器
  const headRow = (
    <>
      <span
        className={cn(
          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-medium",
          isToday && "bg-primary text-primary-foreground",
          !isToday && rest && "text-red-600",
          !isToday && !rest && !inMonth && "text-muted-foreground/60"
        )}
      >
        {date.getDate()}
      </span>
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-[10px] leading-5",
          info.isFestival ? "text-red-500" : "text-muted-foreground",
          !inMonth && "opacity-60"
        )}
      >
        {info.lunarText}
      </span>
      {info.holiday && (
        <span
          className={cn(
            "shrink-0 rounded px-0.5 text-[10px] leading-4",
            rest ? "bg-red-100 text-red-600" : "bg-slate-200 text-slate-500"
          )}
        >
          {rest ? "休" : "班"}
        </span>
      )}
    </>
  )

  return (
    <div
      className={cn(
        "flex min-h-24 min-w-0 flex-col gap-0.5 border-b border-r p-1",
        !inMonth && "bg-muted/30",
        // 今天：整格高亮（淡底 + 内描边），仅日期数字带背景不够醒目
        isToday && "bg-primary/5 ring-2 ring-inset ring-primary/50"
      )}
    >
      {events.length > 0 ? (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger
            render={
              <button
                type="button"
                className="flex w-full items-center gap-1 rounded text-left hover:bg-accent/60"
              />
            }
          >
            {headRow}
          </PopoverTrigger>
          <PopoverContent className="w-72">
            <PopoverHeader>
              <PopoverTitle>
                {date.getMonth() + 1}月{date.getDate()}日 星期{WEEK_FULL_ZH[date.getDay()]}
              </PopoverTitle>
              <PopoverDescription>
                农历{info.lunarText}
                {info.holidayName &&
                  ` · ${info.holidayName}${info.holiday === "work" ? "（调休上班）" : "（放假）"}`}
              </PopoverDescription>
            </PopoverHeader>
            <div className="flex max-h-64 flex-col gap-1 overflow-y-auto">
              {events.map((e) => (
                <EventChip
                  key={e.id}
                  item={e}
                  className="py-0.5 text-xs"
                  onClick={() => {
                    setOpen(false)
                    onDetail(e)
                  }}
                />
              ))}
            </div>
          </PopoverContent>
        </Popover>
      ) : (
        <div className="flex items-center gap-1">{headRow}</div>
      )}

      {events.slice(0, MAX_VISIBLE).map((e) => (
        <EventChip key={e.id} item={e} onClick={() => onDetail(e)} />
      ))}
      {overflow > 0 && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded px-1 text-left text-[10px] leading-4 text-muted-foreground hover:bg-accent"
        >
          +{overflow} 更多
        </button>
      )}
    </div>
  )
}

/** 日程详情弹窗（替代原点击跳转） */
function DetailDialog({
  item,
  onClose,
  onDelete,
}: {
  item: ScheduleItem
  onClose: () => void
  onDelete: (id: string) => void
}) {
  const [y, m, d] = item.date.split("-").map(Number)
  const info = getDayInfo(y, m, d)
  const meta = KIND_META[item.kind]
  const Icon = meta.icon

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="pr-8 text-lg leading-tight">{item.title}</DialogTitle>
          <DialogDescription>
            {m}月{d}日 星期{WEEK_FULL_ZH[new Date(y, m - 1, d).getDay()]} · 农历{info.lunarText}
            {info.holidayName &&
              ` · ${info.holidayName}${info.holiday === "work" ? "（调休上班）" : "（放假）"}`}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-xs",
                meta.chip
              )}
            >
              <Icon className="h-3 w-3" />
              {meta.label}
            </span>
            <span className="text-sm tabular-nums text-muted-foreground">
              {item.time ?? "全天"}
            </span>
          </div>
          {item.note && (
            <p className="rounded-md bg-muted/60 p-2.5 text-sm text-muted-foreground">
              {item.note}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            关闭
          </Button>
          <Button variant="destructive" onClick={() => onDelete(item.id)}>
            删除
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/** 新增日程弹窗 */
function ScheduleFormDialog({
  open,
  value,
  onChange,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  value: ScheduleForm
  onChange: (v: ScheduleForm) => void
  onOpenChange: (open: boolean) => void
  onSubmit: (e: FormEvent<HTMLFormElement>) => void
}) {
  const set = (patch: Partial<ScheduleForm>) => onChange({ ...value, ...patch })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>新增日程</DialogTitle>
          <DialogDescription>保存后会落到对应日期的格子里。</DialogDescription>
        </DialogHeader>

        <form className="grid gap-4" onSubmit={onSubmit}>
          <div className="grid gap-2">
            <label htmlFor="schedule-title" className="text-sm font-medium">
              标题
            </label>
            <Input
              id="schedule-title"
              required
              maxLength={30}
              placeholder="如：版本发布 v2.1"
              value={value.title}
              onChange={(e) => set({ title: e.target.value })}
            />
          </div>

          <div className="grid gap-2">
            <span className="text-sm font-medium">类型</span>
            <div className="flex flex-wrap gap-1.5">
              {SCHEDULE_KINDS.map((k) => {
                const meta = KIND_META[k]
                const Icon = meta.icon
                const active = value.kind === k
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => set({ kind: k })}
                    aria-pressed={active}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs transition-all",
                      meta.chip,
                      active
                        ? "ring-2 ring-ring/30 font-medium"
                        : "opacity-60 hover:opacity-100"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {meta.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <label htmlFor="schedule-date" className="text-sm font-medium">
                日期
              </label>
              <Input
                id="schedule-date"
                required
                type="date"
                value={value.date}
                onChange={(e) => set({ date: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="schedule-time" className="text-sm font-medium">
                时间 <span className="font-normal text-muted-foreground">(选填)</span>
              </label>
              <Input
                id="schedule-time"
                type="time"
                value={value.time}
                onChange={(e) => set({ time: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-2">
            <label htmlFor="schedule-note" className="text-sm font-medium">
              备注 <span className="font-normal text-muted-foreground">(选填)</span>
            </label>
            <Input
              id="schedule-note"
              maxLength={60}
              placeholder="补充说明"
              value={value.note}
              onChange={(e) => set({ note: e.target.value })}
            />
          </div>

          <DialogFooter>
            <Button type="submit">保存</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/**
 * 全景日历：月历看板，每格显示农历、法定假日（休）与调休补班（班），
 * 多类型日程按色条落格；日程点击弹窗查看详情，顶部可新增。
 */
export function PanoramaCalendar() {
  const [cursor, setCursor] = useState(() => new Date())
  const [items, setItems] = useState(mockSchedules)
  const [detail, setDetail] = useState<ScheduleItem | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(() => emptyForm(keyOf(new Date())))

  const year = cursor.getFullYear()
  const month = cursor.getMonth() // 0-based

  const eventMap = useMemo(() => {
    const map = new Map<string, ScheduleItem[]>()
    for (const it of items) {
      const arr = map.get(it.date)
      if (arr) arr.push(it)
      else map.set(it.date, [it])
    }
    return map
  }, [items])

  // 42 格（6 周）：周一起始，含首尾跨月日期；DayInfo 随月份缓存
  const days = useMemo(() => {
    const offset = (new Date(year, month, 1).getDay() + 6) % 7
    const start = new Date(year, month, 1 - offset)
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
      return { date: d, info: getDayInfo(d.getFullYear(), d.getMonth() + 1, d.getDate()) }
    })
  }, [year, month])

  const handleCreate = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!form.title.trim() || !form.date) return
    setItems((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        date: form.date,
        time: form.time || undefined,
        title: form.title.trim(),
        kind: form.kind,
        note: form.note.trim() || undefined,
      },
    ])
    setFormOpen(false)
  }

  const handleDelete = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id))
    setDetail(null)
  }

  const openCreate = () => {
    setForm(emptyForm(keyOf(new Date())))
    setFormOpen(true)
  }

  return (
    <div className="flex h-full flex-col gap-4">
      {/* 页头 */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">全景日历</h1>
        <p className="text-sm text-muted-foreground">
          月历看板：农历 / 法定假日 / 调休补班 + 多类型日程，点击日程弹窗查看，支持新增。
        </p>
      </div>

      {/* 工具栏：月份导航 + 新增 + 图例 */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="上一月"
            onClick={() => setCursor(new Date(year, month - 1, 1))}
          >
            <ChevronLeftIcon />
          </Button>
          <span className="min-w-28 text-center text-base font-semibold tabular-nums">
            {year}年{month + 1}月
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="下一月"
            onClick={() => setCursor(new Date(year, month + 1, 1))}
          >
            <ChevronRightIcon />
          </Button>
          <Button variant="outline" size="sm" className="ml-1" onClick={() => setCursor(new Date())}>
            今天
          </Button>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {SCHEDULE_KINDS.map((k) => {
            const meta = KIND_META[k]
            return (
              <span key={k} className="inline-flex items-center gap-1">
                <span className={cn("h-2.5 w-2.5 rounded-sm", meta.dot)} />
                {meta.label}
              </span>
            )
          })}
        </div>

        <Button onClick={openCreate}>
          <CalendarPlusIcon />
          新增日程
        </Button>
      </div>

      {/* 日期网格 */}
      <div className="flex flex-1 flex-col overflow-hidden rounded-md border">
        <div className="grid grid-cols-7 border-b bg-muted/50">
          {WEEK_ZH.map((w) => (
            <div
              key={w}
              className="py-1.5 text-center text-xs font-medium text-muted-foreground"
            >
              {w}
            </div>
          ))}
        </div>
        {/* 六行均分剩余高度（每行保底 6rem，内容多则整页滚动） */}
        <div className="grid flex-1 grid-cols-7 grid-rows-[repeat(6,minmax(6rem,1fr))] [&>:nth-child(7n)]:border-r-0 [&>:nth-last-child(-n+7)]:border-b-0">
          {days.map(({ date, info }) => (
            <DayCell
              key={keyOf(date)}
              date={date}
              inMonth={date.getMonth() === month}
              info={info}
              events={eventMap.get(keyOf(date)) ?? []}
              onDetail={setDetail}
            />
          ))}
        </div>
      </div>

      {detail && (
        <DetailDialog
          item={detail}
          onClose={() => setDetail(null)}
          onDelete={handleDelete}
        />
      )}
      <ScheduleFormDialog
        open={formOpen}
        value={form}
        onChange={setForm}
        onOpenChange={setFormOpen}
        onSubmit={handleCreate}
      />
    </div>
  )
}
