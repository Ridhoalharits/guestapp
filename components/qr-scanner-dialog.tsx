"use client"

import { useEffect, useRef, useState } from "react"
import type { Guest } from "@/lib/types"
import { getGuestByQR, updateCheckIn } from "@/lib/actions"
import { GuestCard } from "./guest-card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface QrScannerDialogProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

export function QrScannerDialog({ open, onClose, onSuccess }: QrScannerDialogProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const scannerRef = useRef<import("qr-scanner").default | null>(null)
  const [scannedGuest, setScannedGuest] = useState<Guest | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) {
      stopScanner()
      setScannedGuest(null)
      return
    }

    let cancelled = false

    async function startScanner() {
      const QrScanner = (await import("qr-scanner")).default
      if (cancelled || !videoRef.current) return

      const scanner = new QrScanner(
        videoRef.current,
        async (result) => {
          scanner.stop()
          const guest = await getGuestByQR(result.data)
          if (!cancelled) setScannedGuest(guest)
        },
        {
          onDecodeError: () => {},
          maxScansPerSecond: 1,
          highlightScanRegion: true,
          highlightCodeOutline: true,
          returnDetailedScanResult: true,
        }
      )
      scannerRef.current = scanner
      await scanner.start()
    }

    startScanner()

    return () => {
      cancelled = true
      stopScanner()
    }
  }, [open])

  function stopScanner() {
    if (scannerRef.current) {
      scannerRef.current.stop()
      scannerRef.current.destroy()
      scannerRef.current = null
    }
  }

  async function handleCheckIn(pax: number) {
    if (!scannedGuest) return
    setLoading(true)
    try {
      await updateCheckIn(scannedGuest.guestID, pax)
      onSuccess()
      handleClose()
    } catch (err) {
      console.error("Check-in failed:", err)
    } finally {
      setLoading(false)
    }
  }

  function handleClose() {
    stopScanner()
    setScannedGuest(null)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && handleClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Scan QR Code</DialogTitle>
        </DialogHeader>

        {!scannedGuest && (
          <video
            ref={videoRef}
            className="w-full rounded-md border"
            style={{ minHeight: 240 }}
          />
        )}

        {scannedGuest && (
          <GuestCard
            guest={scannedGuest}
            onCheckIn={handleCheckIn}
            onClose={handleClose}
            loading={loading}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
