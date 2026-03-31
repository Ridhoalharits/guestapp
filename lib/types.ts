export interface Guest {
  id: number
  guestID: string
  event_id: string
  nama: string
  alamat: string
  instansiKeluarga: string
  relasi: string
  guestCategory: "VIP" | string
  pax: number
  isCheckIn: boolean
  checkInTime: string | null
  tambahan: boolean
}

export interface GuestFormData {
  event_id: string
  nama: string
  alamat: string
  instansiKeluarga: string
  relasi: string
}

export interface Event {
  id: string
  name: string
  date: string
  description: string
  created_at: string
  created_by: string
}

export interface EventFormData {
  name: string
  date: string
  description: string
}

export interface CsvGuestRow {
  nama: string
  alamat: string
  instansiKeluarga: string
  relasi: string
  guestCategory?: string
}
