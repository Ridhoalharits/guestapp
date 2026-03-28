"use client"

import { useParams, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Sidebar } from "@/components/sidebar"
import { getEventById } from "@/lib/actions"
import type { Event } from "@/lib/types"

export default function EventLayout({ children }: { children: React.ReactNode }) {
  const { eventId } = useParams<{ eventId: string }>()
  const router = useRouter()
  const [event, setEvent] = useState<Event | null>(null)

  useEffect(() => {
    getEventById(eventId).then((e) => {
      if (!e) {
        router.replace("/events")
        return
      }
      setEvent(e)
    })
  }, [eventId, router])

  if (!event) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Loading event...</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar eventId={event.id} eventName={event.name} />
      <main className="ml-60 flex-1 p-6">{children}</main>
    </div>
  )
}
