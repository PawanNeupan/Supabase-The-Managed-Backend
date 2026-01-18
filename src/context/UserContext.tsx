import { createContext, useContext, useEffect, useState } from "react"
import type { Session } from "@supabase/supabase-js"
import { supabase } from "../lib/supabase"

// Define the shape of our user context
type UserContextType = {
  session: Session | null  // Current Supabase session (null if not logged in)
  loading: boolean         // Loading state while checking session
}

// Create the UserContext with default values
const UserContext = createContext<UserContextType>({
  session: null,
  loading: true,
})

// Provider component to wrap the app and provide user info
export const UserProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get the current session on component mount
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    // Listen for auth state changes (login, logout)
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session) // Update session when auth state changes
      }
    )

    // Cleanup subscription when component unmounts
    return () => listener.subscription.unsubscribe()
  }, [])

  // Provide session and loading state to all children
  return (
    <UserContext.Provider value={{ session, loading }}>
      {children}
    </UserContext.Provider>
  )
}

// Custom hook to use user context easily in any component
export const useUser = () => useContext(UserContext)
