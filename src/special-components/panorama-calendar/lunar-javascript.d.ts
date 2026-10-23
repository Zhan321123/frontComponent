/**
 * lunar-javascript 无官方类型包，这里只声明组件用到的最小 API 面。
 * 完整 API 见 https://6tail.cn/calendar/api.html
 */
declare module "lunar-javascript" {
  export class Lunar {
    /** 农历日中文（"初一"…"三十"） */
    getDayInChinese(): string
    /** 农历月中文（"正"…"腊"，闰月带"闰"） */
    getMonthInChinese(): string
    /** 农历日（1-30） */
    getDay(): number
    /** 传统节日（["春节"]…，无则 []） */
    getFestivals(): string[]
    /** 节气（"秋分"…，非节气日返回空串） */
    getJieQi(): string
  }

  export class Solar {
    static fromYmd(year: number, month: number, day: number): Solar
    getLunar(): Lunar
    /** 公历节日（["国庆节"]…，无则 []） */
    getFestivals(): string[]
  }

  export class Holiday {
    /** 日期 "2026-10-01" */
    getDay(): string
    /** 假日名（"国庆节"…） */
    getName(): string
    /** true=调休补班 false=放假 */
    isWork(): boolean
    /** 关联节日日期 */
    getTarget(): string
  }

  export class HolidayUtil {
    /** 某日的法定假日/调休信息；非假日返回 null（未来年份未公布时亦 null） */
    static getHoliday(year: number, month: number, day: number): Holiday | null
    /** 某年全部假日（month 省略=全年） */
    static getHolidays(year: number, month?: number): Holiday[]
    /** 手工修正/补充假日数据 */
    static fix(data: string): void
  }
}
