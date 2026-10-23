import { Outlet } from "react-router-dom"

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"

import { AppSidebar } from "./AppSidebar"
import { Topbar } from "./Topbar"

export function AppLayout() {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar />
        {/* min-w-0：否则宽内容（如横向滚动表格）会把 main 撑出视口，产生整页横向滚动条 */}
        <SidebarInset className="min-w-0">
          <Topbar />
          <div className="flex-1 overflow-y-auto p-6">
            <Outlet />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
