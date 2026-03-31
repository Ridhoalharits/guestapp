import { NextResponse, type NextRequest } from "next/server"
import { createSupabaseMiddlewareClient } from "./lib/supabase-server"

export async function proxy(request: NextRequest) {
  const { supabase, response } = createSupabaseMiddlewareClient(request)

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (!user || error) {
    return NextResponse.redirect(new URL("/", request.url))
  }

  // Check admin role
  const { data: roleData } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .single()

  if (roleData?.role !== "superadmin") {
    await supabase.auth.signOut()
    return NextResponse.redirect(new URL("/?error=unauthorized", request.url))
  }

  return response
}

export const config = {
  matcher: ["/events/:path*"],
}
