import "./index.css"
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom"
import { supabase } from "./lib/supabase"
import { useUser } from "./context/UserContext"

import Dashboard from "./pages/Dashboard"
import Login from "./pages/Login"
import Profile from "./pages/Profile"

export default function App() {
  const { session, loading } = useUser()

  if (loading) return <p>Loading...</p>

  // Extract id and email from session if available
  const userId = session?.user?.id
  const email = session?.user?.email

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
              {/* Show email and id */}
              <span className="text-sm text-gray-700">
                {email} | {userId}
              </span>
              <Link to="/profile" className="hover:text-blue-500">
                Profile
              </Link>
              <button
                onClick={() => supabase.auth.signOut()}
                className="bg-red-500 text-white px-3 py-1 rounded"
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
          {session ? (
            <>
              <Route path="/" element={<Dashboard />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/profile" element={<Profile />} />
            </>
          ) : (
            <Route path="/*" element={<Login />} />
          )}
        </Routes>
      </div>
    </Router>
  )
}
