import * as React from "react"
import { Link } from "react-router-dom"
import { NavMain, type NavMainItem } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import {
  LayoutDashboardIcon,
  DoorOpenIcon,
  UsersIcon,
  RadioIcon,
  PlusIcon,
} from "lucide-react"
import logo from "@/assets/logo.svg"
import { useAuth } from "@/lib/auth-context"

export function AppSidebar({
  activeTab = "overview",
  onSelectTab,
  pendingCount = 0,
  ...props
}: {
  activeTab?: string
  onSelectTab?: (tab: string) => void
  pendingCount?: number
} & React.ComponentProps<typeof Sidebar>) {
  const { user, logout } = useAuth()

  const navMain: NavMainItem[] = [
    {
      title: "Dashboard",
      id: "overview",
      url: "/dashboard",
      icon: <LayoutDashboardIcon className="size-4 shrink-0" />,
    },
    {
      title: "Rooms",
      id: "rooms",
      url: "/dashboard?tab=rooms",
      icon: <DoorOpenIcon className="size-4 shrink-0" />,
      badge: pendingCount,
    },
    {
      title: "Members",
      id: "users",
      url: "/dashboard?tab=users",
      icon: <UsersIcon className="size-4 shrink-0" />,
    },
    {
      title: "Live Monitoring",
      id: "transcripts",
      url: "/dashboard?tab=transcripts",
      icon: <RadioIcon className="size-4 shrink-0" />,
    },
  ]

  const currentUser = {
    name: user?.name || "Admin",
    email: user?.email || "admin@gd-arena.com",
    avatar: user?.avatarUrl || "",
  }

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="border-b border-sidebar-border px-3.5 py-3 gap-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              size="lg"
              className="data-[slot=sidebar-menu-button]:!p-1 hover:bg-sidebar-accent/60 rounded-lg transition-colors"
            >
              <Link to="/" className="flex items-center gap-2.5">
                <div className="flex size-8 items-center justify-center rounded-md bg-background border border-sidebar-border/80 shadow-xs shrink-0 overflow-hidden p-1">
                  <img
                    src={logo}
                    alt="GD Arena logo"
                    className="size-full object-contain"
                  />
                </div>
                <div className="flex flex-1 items-center">
                  <span className="truncate font-heading font-bold text-sm tracking-tight text-sidebar-foreground">
                    GD Arena
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        {/* Quick Create Button — only ONE button, full-width, clean padding */}
        <div className="group-data-[collapsible=icon]:hidden">
          <Button
            asChild
            className="w-full h-9 justify-start gap-2 bg-foreground text-background font-medium hover:bg-foreground/90 shadow-sm rounded-lg text-xs px-3"
            size="sm"
          >
            <Link to="/create-room">
              <PlusIcon className="size-3.5 shrink-0" />
              <span>Quick Create</span>
            </Link>
          </Button>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-3 py-4 gap-6">
        <NavMain
          items={navMain}
          activeTab={activeTab}
          onSelectTab={onSelectTab}
        />
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border px-3 py-2.5">
        <NavUser user={currentUser} onLogout={logout} />
      </SidebarFooter>
    </Sidebar>
  )
}
