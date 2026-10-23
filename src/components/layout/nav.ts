import {
  LayoutGridIcon,
  PenToolIcon,
  SparklesIcon,
  type LucideIcon,
} from "lucide-react"

export interface NavChild {
  title: string
  url: string
}

export interface NavItem {
  title: string
  url: string
  icon: LucideIcon
  children?: NavChild[]
}

export const navItems: NavItem[] = [
  {
    title: "大型组件",
    url: "/super-table",
    icon: LayoutGridIcon,
    children: [{ title: "超级表格", url: "/super-table" }],
  },
  {
    title: "特殊组件",
    url: "/panorama-calendar",
    icon: SparklesIcon,
    children: [
      { title: "全景日历", url: "/panorama-calendar" },
      { title: "虚拟滚动", url: "/virtual-scroll" },
    ],
  },
  { title: "绘制交互", url: "/canvas", icon: PenToolIcon },
]
