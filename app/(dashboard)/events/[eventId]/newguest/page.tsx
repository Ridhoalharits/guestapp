"use client"

import { useState } from "react"
import { useParams } from "next/navigation"
import type { GuestFormData } from "@/lib/types"
import { createGuest } from "@/lib/actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const RELATION_OPTIONS = [
  "TAMU ORTU CPP",
  "TAMU ORTU CPW",
  "KERABAT CPP",
  "KERABAT CPW",
]

export default function NewGuestPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [form, setForm] = useState({ nama: "", alamat: "", instansiKeluarga: "", relasi: "" })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  function validate(): boolean {
    const newErrors: Record<string, string> = {}
    if (!form.nama.trim()) newErrors.nama = "Nama Undangan is required"
    if (!form.alamat.trim()) newErrors.alamat = "Alamat is required"
    if (!form.instansiKeluarga.trim()) newErrors.instansiKeluarga = "Instansi / Keluarga is required"
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const data: GuestFormData = { ...form, event_id: eventId }
      await createGuest(data)
      setSuccess(true)
      setForm({ nama: "", alamat: "", instansiKeluarga: "", relasi: "" })
      setTimeout(() => setSuccess(false), 4000)
    } catch {
      alert("Gagal menambah tamu. Silakan coba lagi.")
    } finally {
      setLoading(false)
    }
  }

  function handleChange(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined as unknown as string }))
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-bold">Informasi Tamu</h1>
        <p className="text-sm text-muted-foreground mt-1">Masukan Informasi Tamu</p>
      </div>

      {success && (
        <div className="px-4 py-3 bg-green-50 border border-green-200 text-green-800 rounded-md text-sm">
          Data berhasil ditambahkan!
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="nama">Nama Undangan</Label>
            <Input
              id="nama"
              placeholder="Masukan Nama Tamu Undangan"
              value={form.nama}
              onChange={(e) => handleChange("nama", e.target.value)}
            />
            {errors.nama && <p className="text-sm text-red-600">{errors.nama}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="alamat">Alamat</Label>
            <Input
              id="alamat"
              placeholder="Masukan Alamat Tamu Undangan"
              value={form.alamat}
              onChange={(e) => handleChange("alamat", e.target.value)}
            />
            {errors.alamat && <p className="text-sm text-red-600">{errors.alamat}</p>}
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="instansiKeluarga">Instansi / Keluarga</Label>
            <Input
              id="instansiKeluarga"
              placeholder="Masukan Asal/Instansi Tamu Undangan"
              value={form.instansiKeluarga}
              onChange={(e) => handleChange("instansiKeluarga", e.target.value)}
            />
            {errors.instansiKeluarga && (
              <p className="text-sm text-red-600">{errors.instansiKeluarga}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Relation</Label>
            <Select value={form.relasi} onValueChange={(v) => handleChange("relasi", v)}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih Relasi" />
              </SelectTrigger>
              <SelectContent>
                {RELATION_OPTIONS.map((opt) => (
                  <SelectItem key={opt} value={opt}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button type="submit" disabled={loading}>
          {loading ? "Menyimpan..." : "Submit"}
        </Button>
      </form>
    </div>
  )
}
