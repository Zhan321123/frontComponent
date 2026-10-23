import { HolidayUtil, Solar } from "lunar-javascript"

/**
 * 日历格子的一天信息：农历小字 + 节假日/调休标记。
 * 数据全部本地计算，不依赖网络：
 * - 农历/节气/节日：lunar-javascript 内置换算表
 * - 法定节假日/调休：HolidayUtil 内置国务院公布数据；
 *   未来年份若库未更新，命中下方 FALLBACK 手写表兜底。
 */
export interface DayInfo {
  /** 格子副标题：传统节日 > 公历节日 > 节气 > 初一("X月") > 农历日 */
  lunarText: string
  /** 节日或节气（lunarText 着色用） */
  isFestival: boolean
  /** rest=放假(休) work=调休补班(班) null=普通日 */
  holiday: "rest" | "work" | null
  /** 法定假日名（"国庆"/"春节"…，弹窗用） */
  holidayName?: string
}

interface HolidayMark {
  holiday: "rest" | "work"
  name: string
}

/** 连续区间的假日展开成 Map 键值对（rest 默认） */
function holidayRange(start: string, end: string, name: string): Record<string, HolidayMark> {
  const [sy, sm, sd] = start.split("-").map(Number)
  const [ey, em, ed] = end.split("-").map(Number)
  const out: Record<string, HolidayMark> = {}
  const d = new Date(sy, sm - 1, sd)
  const last = new Date(ey, em - 1, ed)
  while (d <= last) {
    out[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`] = {
      holiday: "rest",
      name,
    }
    d.setDate(d.getDate() + 1)
  }
  return out
}

const work = (name: string): HolidayMark => ({ holiday: "work", name })

/**
 * 法定节假日手写兜底表（HolidayUtil 无数据时启用）。
 * 2026 年安排：国务院办公厅 2025-11-04 公布。
 * ⚠ 2027 年安排公布后（约 2026 年 10-12 月）：升级 lunar-javascript 或在此补表。
 */
const FALLBACK: Record<string, HolidayMark> = {
  ...holidayRange("2026-01-01", "2026-01-03", "元旦"),
  "2026-01-04": work("元旦"),
  ...holidayRange("2026-02-15", "2026-02-23", "春节"),
  "2026-02-14": work("春节"),
  "2026-02-28": work("春节"),
  ...holidayRange("2026-04-04", "2026-04-06", "清明节"),
  ...holidayRange("2026-05-01", "2026-05-05", "劳动节"),
  "2026-05-09": work("劳动节"),
  ...holidayRange("2026-06-19", "2026-06-21", "端午节"),
  ...holidayRange("2026-09-25", "2026-09-27", "中秋节"),
  ...holidayRange("2026-10-01", "2026-10-07", "国庆节"),
  "2026-09-20": work("国庆节"),
  "2026-10-10": work("国庆节"),
}

/** 某日的农历/节假日信息（y 年 m 月 d 日，均为公历自然数） */
export function getDayInfo(y: number, m: number, d: number): DayInfo {
  const solar = Solar.fromYmd(y, m, d)
  const lunar = solar.getLunar()

  // 农历小字：传统节日 > 公历节日 > 节气 > 初一显月名 > 农历日
  const lunarFest = lunar.getFestivals()
  const solarFest = solar.getFestivals()
  const jieQi = lunar.getJieQi()
  let lunarText: string
  let isFestival = false
  if (lunarFest.length > 0) {
    lunarText = lunarFest[0]
    isFestival = true
  } else if (solarFest.length > 0) {
    lunarText = solarFest[0]
    isFestival = true
  } else if (jieQi) {
    lunarText = jieQi
    isFestival = true
  } else if (lunar.getDay() === 1) {
    lunarText = `${lunar.getMonthInChinese()}月`
  } else {
    lunarText = lunar.getDayInChinese()
  }

  // 节假日/调休：库数据优先，手写表兜底
  const key = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`
  let holiday: DayInfo["holiday"] = null
  let holidayName: string | undefined
  const h = HolidayUtil.getHoliday(y, m, d)
  if (h) {
    holiday = h.isWork() ? "work" : "rest"
    holidayName = h.getName()
  } else {
    const fb = FALLBACK[key]
    if (fb) {
      holiday = fb.holiday
      holidayName = fb.name
    }
  }

  return { lunarText, isFestival, holiday, holidayName }
}
