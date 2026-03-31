import { getSupabase } from "./supabase"
import type { Guest, GuestFormData, Event, EventFormData, CsvGuestRow } from "./types"

// ── Guest actions ──

export async function getGuests(eventId: string, name?: string): Promise<Guest[]> {
  const supabase = getSupabase()
  let query = supabase.from("guestlist").select("*").eq("event_id", eventId)
  if (name) query = query.ilike("nama", `%${name}%`)
  const { data, error } = await query
  if (error) throw error
  return data ?? []
}

export async function getGuestByQR(guestID: string): Promise<Guest | null> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from("guestlist")
    .select("*")
    .eq("guestID", guestID)
    .single()
  if (error) return null
  return data
}

export async function updateCheckIn(guestID: string, pax: number): Promise<void> {
  const supabase = getSupabase()
  const { error } = await supabase
    .from("guestlist")
    .update({ isCheckIn: true, pax, checkInTime: new Date().toISOString() })
    .eq("guestID", guestID)
  if (error) throw error
}

export async function createGuest(data: GuestFormData): Promise<void> {
  const supabase = getSupabase()
  const { error } = await supabase
    .from("guestlist")
    .insert([{ ...data, tambahan: true }])
  if (error) throw error
}

export async function getUserRole(userId: string): Promise<string | null> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .single()
  if (error) return null
  return data?.role ?? null
}

export function formatCheckInTime(timestamp: string): string {
  return new Date(timestamp).toLocaleString("en-US", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function computeStats(guests: Guest[]) {
  const checkedIn = guests.filter((g) => g.isCheckIn).length
  const totalPax = guests.reduce((sum, g) => sum + (g.pax ?? 0), 0)
  return { checkedIn, totalPax }
}

// ── Event actions ──

export async function getEvents(): Promise<Event[]> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .order("date", { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getEventById(id: string): Promise<Event | null> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", id)
    .single()
  if (error) return null
  return data
}

export async function createEvent(formData: EventFormData): Promise<Event> {
  const supabase = getSupabase()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (!user || authError) throw new Error("Not authenticated")
  const { data, error } = await supabase
    .from("events")
    .insert([{ ...formData, created_by: user.id }])
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateEvent(id: string, formData: EventFormData): Promise<void> {
  const supabase = getSupabase()
  const { error } = await supabase
    .from("events")
    .update(formData)
    .eq("id", id)
  if (error) throw error
}

export async function deleteEvent(id: string): Promise<void> {
  const supabase = getSupabase()
  const { error } = await supabase
    .from("events")
    .delete()
    .eq("id", id)
  if (error) throw error
}

export async function getGuestCountByEvent(eventId: string): Promise<number> {
  const supabase = getSupabase()
  const { count, error } = await supabase
    .from("guestlist")
    .select("*", { count: "exact", head: true })
    .eq("event_id", eventId)
  if (error) return 0
  return count ?? 0
}

// ── CSV Import ──

export async function importGuests(
  eventId: string,
  rows: CsvGuestRow[]
): Promise<{ inserted: number; errors: string[] }> {
  const supabase = getSupabase()
  const errors: string[] = []
  let inserted = 0

  const mapped = rows.map((row) => ({
    event_id: eventId,
    nama: row.nama,
    alamat: row.alamat,
    instansiKeluarga: row.instansiKeluarga,
    relasi: row.relasi,
    guestCategory: row.guestCategory || "Non-VIP",
    tambahan: false,
    isCheckIn: false,
    pax: 0,
  }))

  // Batch insert in chunks of 500
  const BATCH_SIZE = 500
  for (let i = 0; i < mapped.length; i += BATCH_SIZE) {
    const batch = mapped.slice(i, i + BATCH_SIZE)
    const { error } = await supabase.from("guestlist").insert(batch)
    if (error) {
      errors.push(`Batch ${Math.floor(i / BATCH_SIZE) + 1}: ${error.message}`)
    } else {
      inserted += batch.length
    }
  }

  return { inserted, errors }
}
