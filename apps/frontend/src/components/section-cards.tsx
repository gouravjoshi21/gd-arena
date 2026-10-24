import { Users, Clock, Radio, CheckCircle2, AlertCircle } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export interface SectionCardsProps {
  metrics: {
    totalUsers: number
    totalRooms: number
    pendingRooms: number
    activeRooms: number
    completedRooms: number
  }
  loading?: boolean
  onPendingClick?: () => void
  onRoomsClick?: () => void
  onUsersClick?: () => void
}

export function SectionCards({
  metrics,
  loading = false,
  onPendingClick,
  onRoomsClick,
  onUsersClick,
}: SectionCardsProps) {
  const completionRate =
    metrics.totalRooms > 0
      ? Math.round((metrics.completedRooms / metrics.totalRooms) * 100)
      : 0

  return (
    <div className="*:data-[slot=card]:shadow-xs grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card">
      {/* Total Users */}
      <Card
        className={`@container/card ${onUsersClick ? "cursor-pointer transition-colors hover:border-primary/50" : ""}`}
        onClick={onUsersClick}
      >
        <CardHeader>
          <CardDescription>Total Users</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {loading ? "..." : metrics.totalUsers.toLocaleString()}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className="border-primary/30 text-primary gap-1">
              <Users className="size-3" />
              Community
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-1.5 font-medium">
            Active Accounts
          </div>
          <div className="text-muted-foreground">
            Registered platform members
          </div>
        </CardFooter>
      </Card>

      {/* Pending Approvals */}
      <Card
        className={`@container/card ${onPendingClick ? "cursor-pointer transition-colors hover:border-amber-500/50" : ""}`}
        onClick={onPendingClick}
      >
        <CardHeader>
          <CardDescription>Pending Approvals</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {loading ? "..." : metrics.pendingRooms.toLocaleString()}
          </CardTitle>
          <CardAction>
            {metrics.pendingRooms > 0 ? (
              <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/30 gap-1 font-medium">
                <AlertCircle className="size-3" />
                Action Required
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/30 gap-1 font-medium">
                <CheckCircle2 className="size-3" />
                All Reviewed
              </Badge>
            )}
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-1.5 font-medium">
            {metrics.pendingRooms > 0 ? "Awaiting review" : "Review queue clear"}
          </div>
          <div className="text-muted-foreground">
            {metrics.pendingRooms > 0
              ? `${metrics.pendingRooms} room(s) waiting for approval`
              : "No rooms pending moderation"}
          </div>
        </CardFooter>
      </Card>

      {/* Active Rooms */}
      <Card
        className={`@container/card ${onRoomsClick ? "cursor-pointer transition-colors hover:border-emerald-500/50" : ""}`}
        onClick={onRoomsClick}
      >
        <CardHeader>
          <CardDescription>Active Rooms</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {loading ? "..." : metrics.activeRooms.toLocaleString()}
          </CardTitle>
          <CardAction>
            {metrics.activeRooms > 0 ? (
              <Badge variant="outline" className="border-emerald-500/40 text-emerald-500 gap-1 font-medium">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Now
              </Badge>
            ) : (
              <Badge variant="outline" className="text-muted-foreground gap-1">
                <Radio className="size-3" />
                Idle
              </Badge>
            )}
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-1.5 font-medium">
            {metrics.activeRooms > 0 ? "Ongoing discussions" : "Standby"}
          </div>
          <div className="text-muted-foreground">
            {metrics.activeRooms > 0
              ? `${metrics.activeRooms} group session(s) in progress`
              : "No active discussions right now"}
          </div>
        </CardFooter>
      </Card>

      {/* Total Rooms / Completed */}
      <Card
        className={`@container/card ${onRoomsClick ? "cursor-pointer transition-colors hover:border-cyan-500/50" : ""}`}
        onClick={onRoomsClick}
      >
        <CardHeader>
          <CardDescription>Total Rooms</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {loading ? "..." : `${metrics.completedRooms}/${metrics.totalRooms}`}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 gap-1 font-medium">
              <Clock className="size-3" />
              {completionRate}% Completed
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-1.5 font-medium">
            Discussion Lifecycles
          </div>
          <div className="text-muted-foreground">
            {metrics.completedRooms} evaluated of {metrics.totalRooms} total rooms
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}

