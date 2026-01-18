import { useEffect, useState } from "react"
import { supabase } from "../lib/supabase"

export default function Dashboard() {
  const [email, setEmail] = useState<string | null>("") // Store logged-in user's email

  useEffect(() => {
    // Fetch the current user session on component mount
    const fetchUser = async () => {
      const { data } = await supabase.auth.getSession()
      setEmail(data.session?.user.email ?? null) // Set email if user is logged in
    }
    fetchUser()
  }, [])

  // Logout the current user
  const handleLogout = async () => {
    await supabase.auth.signOut()
    // Optional: redirect to login page after logout
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      
      {/* Display logged-in email if available */}
      {email && <p className="mt-2">Logged in as: <span className="font-medium">{email}</span></p>}

      {/* Logout button */}
      <button
        className="mt-4 bg-red-500 text-white p-2 hover:bg-red-600"
        onClick={handleLogout}
      >
        Logout
      </button>
    </div>
  )
}
