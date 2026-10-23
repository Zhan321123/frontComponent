import { useMemo } from "react"
import { BellIcon, SearchIcon } from "lucide-react"
import { useLocation } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { SidebarTrigger } from "@/components/ui/sidebar"

import { navItems } from "./nav"

export function Topbar() {
  const { pathname } = useLocation()

  const crumbs = useMemo(() => {
    const parent = navItems.find((item) =>
      item.children?.some((child) => child.url === pathname)
    )
    const child = parent?.children?.find((c) => c.url === pathname)
    const current = navItems.find((item) => item.url === pathname)
    return [parent?.title ?? current?.title, child?.title].filter(
      (c): c is string => Boolean(c)
    )
  }, [pathname])

  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" />
      <div className="h-4 w-px bg-border" />

      <nav className="flex items-center gap-1.5 text-sm">
        {crumbs.length > 1 ? (
          <>
            <span className="text-muted-foreground">{crumbs[0]}</span>
            <span className="text-muted-foreground/40">/</span>
            <span className="font-medium">{crumbs[1]}</span>
          </>
        ) : (
          <span className="font-medium">{crumbs[0]}</span>
        )}
      </nav>

      <div className="ml-auto flex items-center gap-1">
        <Button variant="ghost" size="icon-sm">
          <SearchIcon />
          <span className="sr-only">搜索</span>
        </Button>
        <Button variant="ghost" size="icon-sm">
          <BellIcon />
          <span className="sr-only">通知</span>
        </Button>
      </div>
    </header>
  )
}
