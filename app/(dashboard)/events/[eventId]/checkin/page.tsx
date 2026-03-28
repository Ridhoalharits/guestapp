"use client"

import { useCallback, useEffect, useState } from "react"
import { useParams } from "next/navigation"
import type { Guest } from "@/lib/types"
import { computeStats, getGuests, formatCheckInTime } from "@/lib/actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
import { CheckinDialog } from "@/components/checkin-dialog"
import { QrScannerDialog } from "@/components/qr-scanner-dialog"

const PAGE_SIZE = 10

export default function CheckinPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [guests, setGuests] = useState<Guest[]>([])
  const [allGuests, setAllGuests] = useState<Guest[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [selectedGuest, setSelectedGuest] = useState<Guest | null>(null)
  const [qrOpen, setQrOpen] = useState(false)

  const fetchGuests = useCallback(async (name?: string) => {
    setLoading(true)
    try {
      const data = await getGuests(eventId, name)
      setGuests(data)
      setPage(1)
      if (!name) setAllGuests(data)
    } finally {
      setLoading(false)
    }
  }, [eventId])

  useEffect(() => {
    fetchGuests()
  }, [fetchGuests])

  const stats = computeStats(allGuests)
  const totalPages = Math.ceil(guests.length / PAGE_SIZE)
  const paged = guests.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="flex gap-4">
        <StatCard label="Total Undangan Masuk" value={stats.checkedIn} loading={loading && allGuests.length === 0} />
        <StatCard label="Total Tamu Masuk" value={stats.totalPax} loading={loading && allGuests.length === 0} />
      </div>

      <h1 className="text-xl font-bold">Check In</h1>

      {/* Search + actions */}
      <div className="flex gap-2 max-w-xl">
        <Input
          placeholder="Masukan Nama Tamu Undangan"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && fetchGuests(search)}
          disabled={loading}
        />
        <Button onClick={() => fetchGuests(search)} disabled={loading}>Find Guest</Button>
        <Button variant="outline" onClick={() => { fetchGuests(); setSearch("") }} disabled={loading}>Reset</Button>
        <Button variant="secondary" onClick={() => setQrOpen(true)} disabled={loading}>Scan QR</Button>
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Instansi / Keluarga</TableHead>
              <TableHead>Alamat</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Check In Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: PAGE_SIZE }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-36" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                </TableRow>
              ))
            ) : paged.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  Tidak ada tamu ditemukan
                </TableCell>
              </TableRow>
            ) : (
              paged.map((guest) => (
                <TableRow
                  key={guest.guestID}
                  className="cursor-pointer"
                  onClick={() => setSelectedGuest(guest)}
                >
                  <TableCell className="font-medium capitalize">{guest.nama}</TableCell>
                  <TableCell>
                    <Badge variant={guest.guestCategory === "VIP" ? "default" : "secondary"}>
                      {guest.guestCategory === "VIP" ? "VIP" : "Non-VIP"}
                    </Badge>
                  </TableCell>
                  <TableCell>{guest.instansiKeluarga}</TableCell>
                  <TableCell>{guest.alamat}</TableCell>
                  <TableCell>
                    <Badge variant={guest.isCheckIn ? "destructive" : "default"}>
                      {guest.isCheckIn ? "Checked In" : "Not Yet"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {guest.checkInTime ? formatCheckInTime(guest.checkInTime) : "-"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page === 1 || loading}
        >
          Prev
        </Button>
        <span className="text-sm text-muted-foreground">
          Page {page} of {totalPages || 1}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={page >= totalPages || loading}
        >
          Next
        </Button>
      </div>

      <CheckinDialog
        guest={selectedGuest}
        onClose={() => setSelectedGuest(null)}
        onSuccess={async () => {
          await fetchGuests(search)
          const all = await getGuests(eventId)
          setAllGuests(all)
        }}
      />

      <QrScannerDialog
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        onSuccess={async () => {
          await fetchGuests(search)
          const all = await getGuests(eventId)
          setAllGuests(all)
        }}
      />
    </div>
  )
}

function StatCard({ label, value, loading }: { label: string; value: number; loading: boolean }) {
  return (
    <Card className="w-56">
      <CardContent className="flex flex-col items-center justify-center py-6">
        <p className="text-sm text-muted-foreground text-center">{label}</p>
        {loading ? (
          <Skeleton className="h-12 w-16 mt-2" />
        ) : (
          <p className="text-5xl font-extrabold mt-2">{value}</p>
        )}
      </CardContent>
    </Card>
  )
}
