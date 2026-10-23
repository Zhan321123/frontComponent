import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom"

import { AppLayout } from "@/components/layout/AppLayout"
import { CanvasPlayground } from "@/special-components/canvas-playground"
import { PanoramaCalendar } from "@/special-components/panorama-calendar"
import { SuperTable } from "@/special-components/super-table"
import { VirtualScroll } from "@/special-components/virtual-scroll"

const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/super-table" replace /> },
      { path: "super-table", element: <SuperTable /> },
      { path: "panorama-calendar", element: <PanoramaCalendar /> },
      { path: "virtual-scroll", element: <VirtualScroll /> },
      { path: "canvas", element: <CanvasPlayground /> },
      { path: "*", element: <Navigate to="/super-table" replace /> },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
