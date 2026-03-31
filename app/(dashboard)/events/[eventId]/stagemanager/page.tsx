"use client"

import { useEffect, useRef, useState } from "react"
import { useParams } from "next/navigation"
import type { Guest } from "@/lib/types"
import { getGuests, formatCheckInTime } from "@/lib/actions"
import { getSupabase } from "@/lib/supabase"
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"

interface VipArrival {
  guest: Guest
  notifiedAt: number
}

export default function StageManagerPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [vipCheckins, setVipCheckins] = useState<Guest[]>([])
  const [newArrival, setNewArrival] = useState<VipArrival | null>(null)
  const [loading, setLoading] = useState(true)
  const alertTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Initial load: fetch already checked-in VIPs
  useEffect(() => {
    getGuests(eventId).then((guests) => {
      const vips = guests
        .filter((g) => g.guestCategory === "VIP" && g.isCheckIn)
        .sort((a, b) => {
          if (!a.checkInTime) return 1
          if (!b.checkInTime) return -1
          return new Date(b.checkInTime).getTime() - new Date(a.checkInTime).getTime()
        })
      setVipCheckins(vips)
      setLoading(false)
    })
  }, [eventId])

  // Real-time subscription for new VIP check-ins
  useEffect(() => {
    const supabase = getSupabase()

    const channel = supabase
      .channel(`stagemanager-${eventId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "guestlist",
          filter: `event_id=eq.${eventId}`,
        },
        (payload: RealtimePostgresChangesPayload<Guest>) => {
          const updated = payload.new as Guest
          const previous = payload.old as Partial<Guest>

          // Only trigger when a VIP just checked in (transition from false → true)
          if (
            updated.guestCategory === "VIP" &&
            updated.isCheckIn === true &&
            previous.isCheckIn === false
          ) {
            setVipCheckins((prev) => {
              // Remove old entry if re-checked, prepend new one
              const filtered = prev.filter((g) => g.guestID !== updated.guestID)
              return [updated, ...filtered]
            })

            // Show alert banner
            if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current)
            setNewArrival({ guest: updated, notifiedAt: Date.now() })
            alertTimeoutRef.current = setTimeout(() => setNewArrival(null), 8000)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
      if (alertTimeoutRef.current) clearTimeout(alertTimeoutRef.current)
    }
  }, [eventId])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Stage Manager</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time VIP arrival monitor
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="inline-block h-2 w-2 rounded-full bg-green-500 animate-pulse" />
          Live
        </div>
      </div>

      {/* New arrival alert */}
      {newArrival && (
        <div className="rounded-lg border-2 border-yellow-400 bg-yellow-50 p-4 animate-pulse">
          <p className="text-xs font-semibold uppercase tracking-wide text-yellow-700 mb-1">
            VIP Arriving Now
          </p>
          <p className="text-2xl font-bold text-yellow-900 capitalize">
            {newArrival.guest.nama}
          </p>
          {newArrival.guest.instansiKeluarga && (
            <p className="text-sm text-yellow-800 mt-1">
              {newArrival.guest.instansiKeluarga}
            </p>
          )}
          <p className="text-sm text-yellow-700 mt-1">
            Pax: {newArrival.guest.pax} &middot;{" "}
            {newArrival.guest.checkInTime
              ? formatCheckInTime(newArrival.guest.checkInTime)
              : "Just now"}
          </p>
        </div>
      )}

      {/* Stats */}
      <Card className="w-48">
        <CardContent className="flex flex-col items-center justify-center py-6">
          <p className="text-sm text-muted-foreground text-center">VIP Checked In</p>
          {loading ? (
            <p className="text-5xl font-extrabold mt-2">—</p>
          ) : (
            <p className="text-5xl font-extrabold mt-2">{vipCheckins.length}</p>
          )}
        </CardContent>
      </Card>

      {/* VIP check-in list */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
          VIP Arrivals
        </h2>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : vipCheckins.length === 0 ? (
          <p className="text-sm text-muted-foreground">No VIP check-ins yet.</p>
        ) : (
          <div className="space-y-2">
            {vipCheckins.map((guest) => (
              <div
                key={guest.guestID}
                className="flex items-center justify-between rounded-md border px-4 py-3"
              >
                <div>
                  <p className="font-medium capitalize">{guest.nama}</p>
                  {guest.instansiKeluarga && (
                    <p className="text-sm text-muted-foreground">
                      {guest.instansiKeluarga}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3 text-right">
                  <div>
                    <Badge>VIP</Badge>
                    <p className="text-xs text-muted-foreground mt-1">
                      Pax: {guest.pax}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground w-24">
                    {guest.checkInTime
                      ? formatCheckInTime(guest.checkInTime)
                      : "-"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
