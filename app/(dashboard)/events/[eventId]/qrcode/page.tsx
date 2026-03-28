"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useParams } from "next/navigation"
import QRCode from "react-qr-code"
import type { Guest } from "@/lib/types"
import { getGuests } from "@/lib/actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardFooter } from "@/components/ui/card"

export default function QrCodePage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [guests, setGuests] = useState<Guest[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")

  const fetchGuests = useCallback(async (name?: string) => {
    setLoading(true)
    try {
      const data = await getGuests(eventId, name)
      setGuests(data)
    } finally {
      setLoading(false)
    }
  }, [eventId])

  useEffect(() => {
    fetchGuests()
  }, [fetchGuests])

  function downloadQR(guestID: string, nama: string) {
    const svgEl = document.getElementById(`qr-${guestID}`)
    if (!svgEl) return

    const svgData = new XMLSerializer().serializeToString(svgEl)
    const canvas = document.createElement("canvas")
    const size = 400
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext("2d")!
    const img = new Image()

    img.onload = () => {
      ctx.fillStyle = "#ffffff"
      ctx.fillRect(0, 0, size, size)
      ctx.drawImage(img, 0, 0, size, size)
      const a = document.createElement("a")
      a.download = `${nama.replace(/\s+/g, "_")}_QR.png`
      a.href = canvas.toDataURL("image/png")
      a.click()
    }
    img.src = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgData)))
  }

  function printAll() {
    window.print()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Generate QR Code</h1>
        <Button variant="outline" onClick={printAll} disabled={loading || guests.length === 0}>
          Print All
        </Button>
      </div>

      <div className="flex gap-2 max-w-xl">
        <Input
          placeholder="Cari nama tamu..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && fetchGuests(search)}
          disabled={loading}
        />
        <Button onClick={() => fetchGuests(search)} disabled={loading}>Cari</Button>
        <Button variant="outline" onClick={() => { fetchGuests(); setSearch("") }} disabled={loading}>Reset</Button>
      </div>

      {!loading && (
        <p className="text-sm text-muted-foreground">
          {guests.length} tamu ditemukan
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 print:grid-cols-4">
        {loading
          ? Array.from({ length: 10 }).map((_, i) => (
              <Card key={i} className="flex flex-col items-center p-4 gap-3">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-32 w-32" />
                <Skeleton className="h-6 w-16 rounded-full" />
                <Skeleton className="h-8 w-full" />
              </Card>
            ))
          : guests.length === 0
          ? (
            <p className="col-span-full text-center text-muted-foreground py-12">
              Tidak ada tamu ditemukan
            </p>
          )
          : guests.map((guest) => (
              <Card key={guest.guestID} className="flex flex-col items-center p-4 gap-2">
                <CardContent className="flex flex-col items-center gap-2 p-0 w-full">
                  <p className="text-sm font-semibold text-center capitalize leading-tight line-clamp-2">
                    {guest.nama}
                  </p>
                  <div className="p-2 bg-white border rounded-md">
                    <QRCode
                      id={`qr-${guest.guestID}`}
                      value={guest.guestID}
                      size={160}
                      level="M"
                    />
                  </div>
                  <Badge
                    variant={guest.guestCategory === "VIP" ? "default" : "secondary"}
                    className="text-xs"
                  >
                    {guest.guestCategory === "VIP" ? "VIP" : "Regular"}
                  </Badge>
                  {guest.instansiKeluarga && (
                    <p className="text-xs text-muted-foreground text-center truncate w-full">
                      {guest.instansiKeluarga}
                    </p>
                  )}
                </CardContent>
                <CardFooter className="p-0 w-full print:hidden">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-xs"
                    onClick={() => downloadQR(guest.guestID, guest.nama)}
                  >
                    Download
                  </Button>
                </CardFooter>
              </Card>
            ))}
      </div>

      <style>{`
        @media print {
          aside, nav, .print\\:hidden { display: none !important; }
          body { margin: 0; }
        }
      `}</style>
    </div>
  )
}
