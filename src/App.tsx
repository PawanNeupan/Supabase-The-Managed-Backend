// Import global CSS for styling
import "./index.css"

// React Router for routing between pages
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom"

// React hooks: useEffect for side-effects, useState for state
import { useEffect, useState } from "react"

// Supabase client for database and authentication
import { supabase } from "./lib/supabase"

// Custom context to get user session
import { useUser } from "./context/UserContext"

// Pages of the app
import Dashboard from "./pages/Dashboard"
import Login from "./pages/Login"
import Profile from "./pages/Profile"

// -------------------- Protected Route Component --------------------
// Wraps any route that requires authentication
// If user is logged in (session exists), show the children components
// Otherwise, redirect to Login page
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { session, loading } = useUser() // Get current session and loading state
  if (loading) return <p>Loading...</p> // Show loading while checking session
  return session ? <>{children}</> : <Login /> // Show page if logged in, else Login
}

// -------------------- Main App Component --------------------
export default function App() {
  const { session, loading } = useUser() // Get user session & loading state
  const [username, setUsername] = useState<string>("") // Store current user's username
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null) // Store avatar URL

  // -------------------- Fetch Profile Data --------------------
  useEffect(() => {
    if (!session?.user) {
      // No user logged in → reset state
      setUsername("")
      setAvatarUrl(null)
      return
    }

    // Async function to fetch profile from Supabase
    const fetchProfile = async () => {
      const { data, error } = await supabase
        .from("profiles") // Table name
        .select("username, avatar_url") // Columns to fetch
        .eq("id", session.user.id) // Match current user ID
        .single() // Expect only one row

      if (error) {
        console.error("Failed to fetch profile for navbar:", error.message)
        // Optional: default values or error handling
      } else {
        // Set fetched username & avatar URL
        setUsername(data?.username || "User")
        setAvatarUrl(data?.avatar_url || null)
      }
    }

    fetchProfile() // Call the function
  }, [session]) // Run whenever session changes

  if (loading) return <p>Loading...</p> // Show loading while checking session

  // -------------------- JSX: App Layout --------------------
  return (
    <Router>
      {/* -------------------- NAVIGATION BAR -------------------- */}
      <nav className="bg-gray-200 px-6 py-4 font-bold flex items-center shadow-md fixed top-0 w-full z-50">
        
        {/* LEFT SIDE: App Name / Home Link */}
        <div className="flex-1">
          <Link to="/" className="hover:text-blue-500">
            My App
          </Link>
        </div>

        {/* CENTER: Dashboard or Login Link */}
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

        {/* RIGHT SIDE: User info / Profile / Logout */}
        <div className="flex-1 text-right flex gap-4 justify-end items-center">
          {session ? (
            <>
              {/* Show username and avatar */}
              <div className="flex items-center gap-2">
                {avatarUrl && (
                  <img
                    src={avatarUrl} // User avatar
                    alt="Avatar"
                    className="w-8 h-8 rounded-full border"
                  />
                )}
                <span className="text-sm text-gray-700">{username}</span>
              </div>
              {/* Profile page link */}
              <Link to="/profile" className="hover:text-blue-500">
                Profile
              </Link>
              {/* Logout button */}
              <button
                onClick={() => supabase.auth.signOut()} // Sign out user
                className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
              >
                Logout
              </button>
            </>
          ) : null}
        </div>
      </nav>

      {/* -------------------- PAGE CONTENT -------------------- */}
      <div className="pt-24 px-6">
        <Routes>
          {/* "/" and "/dashboard" are protected */}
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
          {/* "/profile" is protected */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
        </Routes>
      </div>
    </Router>
  )
}
