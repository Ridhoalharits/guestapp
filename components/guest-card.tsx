"use client"

import { useState } from "react"
import type { Guest } from "@/lib/types"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatCheckInTime } from "@/lib/actions"

interface GuestCardProps {
  guest: Guest
  onCheckIn: (pax: number) => void
  onClose: () => void
  loading?: boolean
}

export function GuestCard({ guest, onCheckIn, onClose, loading }: GuestCardProps) {
  const [pax, setPax] = useState("")

  function handleCheckIn() {
    const count = parseInt(pax)
    if (!count || count < 1) {
      alert("Masukan Jumlah Tamu")
      return
    }
    onCheckIn(count)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="text-center space-y-1">
        <p className="text-sm text-muted-foreground">Apakah anda yakin untuk melakukan Check In?</p>
      </div>

      <h2 className="text-xl font-bold capitalize">{guest.nama}</h2>

      <div className="space-y-3 text-sm">
        <Row label="Category">
          <Badge variant={guest.guestCategory === "VIP" ? "default" : "secondary"}>
            {guest.guestCategory === "VIP" ? "VIP" : "Regular"}
          </Badge>
        </Row>
        <Row label="Instansi / Keluarga">
          <span className="capitalize">{guest.instansiKeluarga}</span>
        </Row>
        <Row label="Alamat">
          <span className="capitalize">{guest.alamat}</span>
        </Row>
        <Row label="Relasi">
          <span className="capitalize">{guest.relasi}</span>
        </Row>
        <Row label="Status">
          <Badge variant={guest.isCheckIn ? "destructive" : "default"}>
            {guest.isCheckIn ? "Already Checked In" : "Not Yet Checked In"}
          </Badge>
        </Row>
        {guest.isCheckIn && guest.checkInTime && (
          <Row label="Check In Time">
            <span>{formatCheckInTime(guest.checkInTime)}</span>
          </Row>
        )}
        <Row label="Pax">
          <span>{guest.pax ?? 0}</span>
        </Row>
      </div>

      <div className="space-y-2 mt-2">
        <Label htmlFor="pax-input">Number of Persons</Label>
        <Input
          id="pax-input"
          type="number"
          min={1}
          placeholder="Enter number of persons"
          value={pax}
          onChange={(e) => setPax(e.target.value)}
        />
      </div>

      <div className="flex gap-3 mt-2">
        <Button onClick={handleCheckIn} disabled={loading} className="bg-green-700 hover:bg-green-800">
          {loading ? "Checking in..." : "Check In"}
        </Button>
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      </div>
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between items-center gap-4">
      <span className="text-muted-foreground shrink-0">{label}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  )
}
