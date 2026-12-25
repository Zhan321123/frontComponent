/** 模拟后端分页接口：数据按索引确定性生成 + 随机延迟 */

export interface PhotoItem {
  id: number
  name: string
  /** 0-360，黄金角散列让相邻项颜色自然散开 */
  hue: number
}

export interface MockBackend {
  getTotal: () => Promise<number>
  fetchRange: (start: number, count: number) => Promise<PhotoItem[]>
}

export function createMockBackend(total: number, latency = 150): MockBackend {
  const delay = () => latency + Math.random() * latency
  return {
    getTotal: () => new Promise((resolve) => setTimeout(() => resolve(total), delay())),
    fetchRange: (start, count) =>
      new Promise((resolve) =>
        setTimeout(() => {
          const n = Math.max(0, Math.min(count, total - start))
          resolve(
            Array.from({ length: n }, (_, i) => {
              const id = start + i
              return {
                id,
                name: `IMG_${String(id).padStart(7, "0")}`,
                hue: Math.round((id * 137.508) % 360),
              }
            })
          )
        }, delay())
      ),
  }
}
