/** 超级表格演示数据：行类型、列配置、随机 mock 生成与 CSV 导出 */

export interface PersonRow {
  id: string
  name: string
  account: string
  phone: string
  gender: "男" | "女"
  /** 统一存储格式 "YYYY-MM-DD HH:mm:ss"，字典序即时间序 */
  createdAt: string
  email: string
  company: string
}

export type ColumnKey = Exclude<keyof PersonRow, "id">

export interface ColumnConfig {
  key: ColumnKey
  title: string
  /** 表头是否提供行内搜索 */
  searchable: boolean
  width: number
}

/** 时间列不支持搜索，其余列支持多列交集搜索 */
export const COLUMNS: ColumnConfig[] = [
  { key: "name", title: "名称", searchable: true, width: 140 },
  { key: "account", title: "账号", searchable: true, width: 150 },
  { key: "phone", title: "手机", searchable: true, width: 140 },
  { key: "gender", title: "性别", searchable: true, width: 90 },
  { key: "createdAt", title: "时间", searchable: false, width: 180 },
  { key: "email", title: "邮箱", searchable: true, width: 220 },
  { key: "company", title: "公司", searchable: true, width: 190 },
]

export const GENDERS = ["男", "女"] as const

/* ---------- 随机 mock 数据 ---------- */

const SURNAMES = "赵钱孙李周吴郑王冯陈蒋沈韩杨朱秦许何吕张孔曹严金魏陶姜".split("")
const GIVEN_NAMES = [
  "伟", "芳", "娜", "敏", "静", "磊", "军", "洋", "勇", "杰",
  "涛", "明", "超", "秀英", "霞", "平", "刚", "桂英", "晨曦", "子涵",
  "浩然", "雨桐", "思远", "梦琪", "天佑", "嘉禾", "一鸣", "若彤",
]
const COMPANIES = [
  "字节智创", "云途科技", "星海互联", "光年数据", "青藤软件", "极狐智能",
  "蓝鲸云服", "纵横数码", "迅捷网络", "拾光传媒", "恒宇制造", "启明教育",
]
const EMAIL_DOMAINS = ["qq.com", "163.com", "gmail.com", "outlook.com", "126.com", "corp.cn"]
const LETTERS = "abcdefghijklmnopqrstuvwxyz".split("")

const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)]

const randInt = (min: number, max: number) =>
  min + Math.floor(Math.random() * (max - min + 1))

const pad2 = (n: number) => String(n).padStart(2, "0")

export function formatDateTime(d: Date): string {
  return (
    `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}` +
    ` ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
  )
}

function mockRow(): PersonRow {
  const name = pick(SURNAMES) + pick(GIVEN_NAMES)
  const account = Array.from({ length: randInt(6, 10) }, () => pick(LETTERS)).join("")
  const phone = `1${randInt(3, 9)}${Array.from({ length: 9 }, () => randInt(0, 9)).join("")}`
  // 近两年内的随机时间
  const timestamp = Date.now() - randInt(0, 2 * 365 * 24 * 60 * 60 * 1000)
  return {
    id: crypto.randomUUID(),
    name,
    account,
    phone,
    gender: pick(GENDERS),
    createdAt: formatDateTime(new Date(timestamp)),
    email: `${account}@${pick(EMAIL_DOMAINS)}`,
    company: pick(COMPANIES),
  }
}

export function mockRows(count = 200): PersonRow[] {
  return Array.from({ length: count }, mockRow)
}

/* ---------- 时间 <-> datetime-local 控件值 ---------- */

export function toDatetimeInput(v: string): string {
  return v.replace(" ", "T")
}

export function fromDatetimeInput(v: string): string {
  const [date, time = "00:00:00"] = v.split("T")
  const [h = "00", m = "00", s = "00"] = time.split(":")
  return `${date} ${h.padStart(2, "0")}:${m.padStart(2, "0")}:${s.padStart(2, "0")}`
}

/* ---------- CSV 导出 ---------- */

const CSV_HEADER = COLUMNS.map((c) => c.title)

const csvEscape = (field: string) =>
  /[",\n\r]/.test(field) ? `"${field.replace(/"/g, '""')}"` : field

/** 导出所见即所得：调用方传入当前筛选 + 排序后的全量行（所有页） */
export function exportCsv(rows: PersonRow[]) {
  const lines = [
    CSV_HEADER.join(","),
    ...rows.map((row) => COLUMNS.map((c) => csvEscape(String(row[c.key]))).join(",")),
  ]
  // String.fromCharCode(0xfeff) 即 BOM，避免源码里出现不可见字符
  const bom = String.fromCharCode(0xfeff)
  const blob = new Blob([bom + lines.join("\r\n")], {
    type: "text/csv;charset=utf-8",
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `超级表格-${formatDateTime(new Date()).replace(/[-: ]/g, "")}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
