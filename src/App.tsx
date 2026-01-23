// -------------------- GLOBAL IMPORTS --------------------
import "./index.css" // Global Tailwind or custom CSS
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom"
import { useEffect, useState } from "react"
import { supabase } from "./lib/supabase"
import { useUser } from "./context/UserContext"

// -------------------- PAGES --------------------
import Dashboard from "./pages/Dashboard"
import Login from "./pages/Login"
import Profile from "./pages/Profile"

// -------------------- PROTECTED ROUTE --------------------
// Ensures user is logged in to access certain pages
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { session, loading } = useUser()
  if (loading) return <p className="text-center mt-10">Loading...</p>
  return session ? <>{children}</> : <Login />
}

// -------------------- MAIN APP COMPONENT --------------------
export default function App() {
  const { session, loading } = useUser() // User session & loading state
  const [username, setUsername] = useState<string>("") // Username for navbar
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null) // Avatar URL

  // -------------------- FETCH PROFILE DATA --------------------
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
        console.error("Navbar profile fetch failed:", error.message)
      } else {
        setUsername(data?.username || "User")
        setAvatarUrl(data?.avatar_url || null)
      }
    }

    fetchProfile()
  }, [session])

  if (loading) return <p className="text-center mt-10">Loading...</p>

  // -------------------- JSX --------------------
  return (
    <Router>
      {/* -------------------- NAVIGATION BAR -------------------- */}
      <nav className="bg-white shadow-md fixed top-0 w-full z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          {/* LEFT: App Name / Home */}
          <div className="text-xl font-bold text-blue-600 hover:text-blue-500">
            <Link to="/">My App</Link>
          </div>

          {/* CENTER: Main Links */}
          <div className="hidden md:flex gap-6 font-medium text-gray-700">
            {session ? (
              <>
                <Link
                  to="/dashboard"
                  className="hover:text-blue-500 transition-colors duration-200"
                >
                  Dashboard
                </Link>
                
              </>
            ) : (
              <Link
                to="/"
                className="hover:text-blue-500 transition-colors duration-200"
              >
                Login
              </Link>
            )}
          </div>

          {/* RIGHT: User Info & Logout */}
          {session && (
            <div className="flex items-center gap-4">
              {/* Avatar + Username */}
              <div className="flex items-center gap-2">
                {avatarUrl && (
                  <img
                    src={avatarUrl}
                    alt="Avatar"
                    className="w-8 h-8 rounded-full border shadow-sm"
                  />
                )}
                <span className="text-sm text-gray-700">{username}</span>
              </div>
              <Link
                  to="/profile"
                  className="hover:text-blue-500 transition-colors duration-200"
                >
                  Profile
                </Link>

              {/* Logout Button */}
              <button
                onClick={() => supabase.auth.signOut()}
                className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 transition-colors duration-200"
              >
                Logout
              </button>
            </div>
          )}

          {/* MOBILE MENU BUTTON (OPTIONAL) */}
          {/* You can add a hamburger menu for mobile here */}
        </div>
      </nav>

      {/* -------------------- PAGE CONTENT -------------------- */}
      <div className="pt-24 px-6 max-w-7xl mx-auto">
        <Routes>
          {/* Protected pages */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          {/* Add public routes like Login, Register here if needed */}
        </Routes>
      </div>
    </Router>
  )
}
