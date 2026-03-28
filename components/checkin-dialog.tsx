"use client"

import { useState } from "react"
import type { Guest } from "@/lib/types"
import { updateCheckIn } from "@/lib/actions"
import { GuestCard } from "./guest-card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface CheckinDialogProps {
  guest: Guest | null
  onClose: () => void
  onSuccess: () => void
}

export function CheckinDialog({ guest, onClose, onSuccess }: CheckinDialogProps) {
  const [loading, setLoading] = useState(false)

  async function handleCheckIn(pax: number) {
    if (!guest) return
    setLoading(true)
    try {
      await updateCheckIn(guest.guestID, pax)
      onSuccess()
      onClose()
    } catch (err) {
      console.error("Check-in failed:", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={!!guest} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Check In Confirmation</DialogTitle>
        </DialogHeader>
        {guest && (
          <GuestCard
            guest={guest}
            onCheckIn={handleCheckIn}
            onClose={onClose}
            loading={loading}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
