import { createClient } from "@supabase/supabase-js"

// Create and export Supabase client to interact with your project
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL!,       // Your Supabase project URL
  import.meta.env.VITE_SUPABASE_ANON_KEY!   // Public (anon) key for frontend access
)
