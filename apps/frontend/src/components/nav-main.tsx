import * as React from "react"
import { Link } from "react-router-dom"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

import { cn } from "@/lib/utils"

export interface NavMainItem {
  title: string
  id: string
  url: string
  icon?: React.ReactNode
  badge?: number
}

export function NavMain({
  items,
  activeTab,
  onSelectTab,
}: {
  items: NavMainItem[]
  activeTab?: string
  onSelectTab?: (id: string) => void
}) {
  return (
    <SidebarGroup className="p-0">
      <SidebarGroupContent>
        <SidebarMenu className="gap-1.5">
          {items.map((item) => {
            const isActive = activeTab === item.id
            return (
              <SidebarMenuItem key={item.id}>
                <SidebarMenuButton
                  asChild
                  tooltip={item.title}
                  isActive={isActive}
                  className={cn(
                    "h-9 px-3 text-sm font-medium transition-colors",
                    isActive
                      ? "!bg-sidebar-accent !text-sidebar-accent-foreground font-semibold shadow-xs"
                      : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
                  )}
                >
                  <Link
                    to={item.url}
                    onClick={() => onSelectTab?.(item.id)}
                  >
                    {item.icon}
                    <span>{item.title}</span>
                    {Boolean(item.badge && item.badge > 0) && (
                      <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-primary/20 text-[10px] font-semibold text-primary px-1.5">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
