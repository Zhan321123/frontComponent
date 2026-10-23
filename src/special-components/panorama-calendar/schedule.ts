import {
  ClipboardCheckIcon,
  FlagIcon,
  RocketIcon,
  UsersIcon,
  WrenchIcon,
  type LucideIcon,
} from "lucide-react"

export const pad = (n: number) => String(n).padStart(2, "0")

/** Date -> yyyy-MM-dd（本地时区，不走 toISOString 避免拨偏一天） */
export const keyOf = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** 日程类型 */
export type ScheduleKind = "meeting" | "review" | "release" | "delivery" | "inspection"

export interface KindMeta {
  label: string
  icon: LucideIcon
  /** 事件条样式：浅底 + 深字 + 描边 */
  chip: string
  /** 图例色点 */
  dot: string
}

export const KIND_META: Record<ScheduleKind, KindMeta> = {
  meeting: {
    label: "会议",
    icon: UsersIcon,
    chip: "bg-sky-50 text-sky-700 border-sky-200",
    dot: "bg-sky-600",
  },
  review: {
    label: "评审",
    icon: ClipboardCheckIcon,
    chip: "bg-violet-50 text-violet-700 border-violet-200",
    dot: "bg-violet-600",
  },
  release: {
    label: "上线",
    icon: RocketIcon,
    chip: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dot: "bg-emerald-600",
  },
  delivery: {
    label: "交付",
    icon: FlagIcon,
    chip: "bg-indigo-50 text-indigo-700 border-indigo-200",
    dot: "bg-indigo-600",
  },
  inspection: {
    label: "巡检",
    icon: WrenchIcon,
    chip: "bg-amber-50 text-amber-700 border-amber-200",
    dot: "bg-amber-600",
  },
}

export const SCHEDULE_KINDS = Object.keys(KIND_META) as ScheduleKind[]

/** 日历格子里的一条日程 */
export interface ScheduleItem {
  id: string
  /** yyyy-MM-dd */
  date: string
  /** HH:mm，缺省视为全天 */
  time?: string
  title: string
  kind: ScheduleKind
  note?: string
}

/** 新增日程表单的受控值 */
export interface ScheduleForm {
  title: string
  kind: ScheduleKind
  date: string
  time: string
  note: string
}

export function emptyForm(today: string): ScheduleForm {
  return { title: "", kind: "meeting", date: today, time: "", note: "" }
}

/* ---------------- 随机演示数据 ---------------- */

const TITLES: Record<ScheduleKind, string[]> = {
  meeting: ["周会", "项目对齐会", "需求讨论", "跨部门沟通", "评审准备会", "季度规划会"],
  review: ["代码评审", "设计评审", "测试报告评审", "验收评审", "方案评审"],
  release: ["版本发布", "灰度上线", "生产部署", "回归验证", "回滚演练"],
  delivery: ["一期交付", "二期交付", "客户验收", "文档交付", "联调交付"],
  inspection: ["服务器巡检", "安全扫描", "备份检查", "证书续期", "性能巡检"],
}

const NOTES = [
  "提前准备材料",
  "线上进行",
  "拉上测试同学",
  "注意检查依赖版本",
  "结束后同步结论",
  "客户现场",
  "",
]

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function mockMonth(year: number, month: number, out: ScheduleItem[]) {
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const count = 10 + Math.floor(Math.random() * 70)
  for (let i = 0; i < count; i++) {
    const kind = pick(SCHEDULE_KINDS)
    out.push({
      id: crypto.randomUUID(),
      date: `${year}-${pad(month + 1)}-${pad(1 + Math.floor(Math.random() * daysInMonth))}`,
      time:
        Math.random() < 0.6
          ? `${pad(9 + Math.floor(Math.random() * 9))}:${pick(["00", "15", "30", "45"])}`
          : undefined,
      title: pick(TITLES[kind]),
      kind,
      note: pick(NOTES) || undefined,
    })
  }
}

/** 随机生成当前月份前后各一个月的演示日程 */
export function mockSchedules(): ScheduleItem[] {
  const now = new Date()
  const out: ScheduleItem[] = []
  for (const offset of [-1, 0, 1]) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1)
    mockMonth(d.getFullYear(), d.getMonth(), out)
  }
  return out
}
