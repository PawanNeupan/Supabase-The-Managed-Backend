import "./index.css"
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom"
import { useEffect, useState } from "react"  // Added for profile fetching
import { supabase } from "./lib/supabase"
import { useUser } from "./context/UserContext"

import Dashboard from "./pages/Dashboard"
import Login from "./pages/Login"
import Profile from "./pages/Profile"

// Protected Route Component
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { session, loading } = useUser()
  if (loading) return <p>Loading...</p>
  return session ? <>{children}</> : <Login />
}

export default function App() {
  const { session, loading } = useUser()
  const [username, setUsername] = useState<string>("")
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)

  // Fetch profile data when session changes
  useEffect(() => {
    if (!session?.user) {
      setUsername("")
      setAvatarUrl(null)
      return
    }

    const fetchProfile = async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("username, avatar_url")
        .eq("id", session.user.id)
        .single()

      if (error) {
        console.error("Failed to fetch profile for navbar:", error.message)
        // Optional: Set a default or show an error, but keep app functional
      } else {
        setUsername(data?.username || "User")
        setAvatarUrl(data?.avatar_url || null)
      }
    }

    fetchProfile()
  }, [session])

  if (loading) return <p>Loading...</p>

  return (
    <Router>
      {/* NAVIGATION BAR */}
      <nav className="bg-gray-200 px-6 py-4 font-bold flex items-center shadow-md fixed top-0 w-full z-50">
        {/* LEFT */}
        <div className="flex-1">
          <Link to="/" className="hover:text-blue-500">
            My App
          </Link>
        </div>

        {/* CENTER */}
        <div className="flex-1 text-center">
          {session ? (
            <Link to="/dashboard" className="hover:text-blue-500">
              Dashboard
            </Link>
          ) : (
            <Link to="/login" className="hover:text-blue-500">
              Login
            </Link>
          )}
        </div>

        {/* RIGHT */}
        <div className="flex-1 text-right flex gap-4 justify-end items-center">
          {session ? (
            <>
              {/* Show username and avatar */}
              <div className="flex items-center gap-2">
                {avatarUrl && (
                  <img
                    src={avatarUrl}
                    alt="Avatar"
                    className="w-8 h-8 rounded-full border"
                  />
                )}
                <span className="text-sm text-gray-700">{username}</span>
              </div>
              <Link to="/profile" className="hover:text-blue-500">
                Profile
              </Link>
              <button
                onClick={() => supabase.auth.signOut()}
                className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
              >
                Logout
              </button>
            </>
          ) : null}
        </div>
      </nav>

      {/* PAGE CONTENT */}
      <div className="pt-24 px-6">
        <Routes>
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        </Routes>
      </div>
    </Router>
  )
}