"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { getSupabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"

interface SidebarProps {
  eventId: string
  eventName: string
}

export function Sidebar({ eventId, eventName }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [userEmail, setUserEmail] = useState<string | null>(null)

  useEffect(() => {
    getSupabase().auth.getUser().then(({ data: { user } }) => {
      setUserEmail(user?.email ?? null)
    })
  }, [])

  const navItems = [
    { label: "Check In", href: `/events/${eventId}/checkin` },
    { label: "Daftar Tamu", href: `/events/${eventId}/daftartamu` },
    { label: "Stage Manager", href: `/events/${eventId}/stagemanager` },
    { label: "Input Guest Data", href: `/events/${eventId}/newguest` },
    { label: "Generate QR Code", href: `/events/${eventId}/qrcode` },
    { label: "Import CSV", href: `/events/${eventId}/import` },
  ]

  async function handleSignOut() {
    await getSupabase().auth.signOut()
    router.push("/")
  }

  return (
    <aside className="fixed top-0 left-0 h-screen w-60 bg-white border-r flex flex-col p-4 gap-1">
      <div className="px-2 py-4 mb-2">
        <h1 className="text-lg font-semibold text-gray-900">E-Guest List</h1>
        <p className="text-sm text-muted-foreground truncate mt-1" title={eventName}>
          {eventName}
        </p>
      </div>

      <nav className="flex flex-col gap-1 flex-1">
        <Link href="/events">
          <span className="flex items-center px-3 py-2 rounded-md text-xs font-medium text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors">
            &larr; Back to Events
          </span>
        </Link>

        {navItems.map((item) => (
          <Link key={item.href} href={item.href}>
            <span
              className={cn(
                "flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors",
                pathname === item.href
                  ? "bg-gray-100 text-gray-900"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              {item.label}
            </span>
          </Link>
        ))}
      </nav>

      {userEmail && (
        <div className="px-3 py-2 mb-1">
          <p className="text-xs text-muted-foreground">Logged in as</p>
          <p className="text-xs font-medium text-gray-700 truncate" title={userEmail}>{userEmail}</p>
        </div>
      )}
      <Button
        variant="ghost"
        className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
        onClick={handleSignOut}
      >
        Log Out
      </Button>
    </aside>
  )
}
