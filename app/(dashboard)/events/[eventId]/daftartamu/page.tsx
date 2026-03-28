"use client"

import { useCallback, useEffect, useState } from "react"
import { useParams } from "next/navigation"
import type { Guest } from "@/lib/types"
import { getGuests, formatCheckInTime } from "@/lib/actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const SKELETON_ROWS = 8

export default function DaftarTamuPage() {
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

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Daftar Tamu</h1>

      <div className="flex gap-2 max-w-xl">
        <Input
          placeholder="Masukan Nama Tamu Undangan"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && fetchGuests(search)}
          disabled={loading}
        />
        <Button onClick={() => fetchGuests(search)} disabled={loading}>Cari</Button>
        <Button variant="outline" onClick={() => { fetchGuests(); setSearch("") }} disabled={loading}>Reset</Button>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Instansi / Keluarga</TableHead>
              <TableHead>Alamat</TableHead>
              <TableHead>Tamu Dari</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Check In Time</TableHead>
              <TableHead>Pax</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: SKELETON_ROWS }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-36" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                </TableRow>
              ))
            ) : guests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                  Tidak ada tamu ditemukan
                </TableCell>
              </TableRow>
            ) : (
              guests.map((guest) => (
                <TableRow key={guest.guestID}>
                  <TableCell className="font-medium capitalize">{guest.nama}</TableCell>
                  <TableCell>
                    <Badge variant={guest.guestCategory === "VIP" ? "default" : "secondary"}>
                      {guest.guestCategory === "VIP" ? "VIP" : "Non-VIP"}
                    </Badge>
                  </TableCell>
                  <TableCell>{guest.instansiKeluarga}</TableCell>
                  <TableCell>{guest.alamat}</TableCell>
                  <TableCell>{guest.relasi}</TableCell>
                  <TableCell>
                    <Badge variant={guest.isCheckIn ? "destructive" : "default"}>
                      {guest.isCheckIn ? "Checked In" : "Not Check In"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {guest.checkInTime ? formatCheckInTime(guest.checkInTime) : "-"}
                  </TableCell>
                  <TableCell>{guest.pax ?? 0}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
