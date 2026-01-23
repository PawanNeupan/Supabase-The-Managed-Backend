// React hook for state
import { useState } from "react"

// Supabase client for auth
import { supabase } from "../lib/supabase"

// -------------------- Login Component --------------------
export default function Login() {
  // State for email & password inputs
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  // Toggle between Login and Signup forms
  const [isSignup, setIsSignup] = useState(false)

  // Error messages
  const [error, setError] = useState<string | null>(null)

  // -------------------- SIGN UP --------------------
  const handleSignup = async () => {
    setError(null) // Clear previous errors

    // Use Supabase auth to sign up with email/password
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) {
      setError(error.message)
      return
    }

    alert("Signup successful! Please confirm your email before logging in.")
    setIsSignup(false) // Switch to login form after signup
  }

  // -------------------- LOGIN --------------------
  const handleLogin = async () => {
    setError(null)

    // Supabase email/password login
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError(error.message)
      return
    }

    const user = data.user
    if (!user) {
      setError("Login succeeded but no user found.")
      return
    }

    // Fetch profile row from 'profiles' table
    // (Assumes a trigger in Supabase auto-creates a profile for each new user)
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    if (profileError) {
      setError(`Failed to fetch profile: ${profileError.message}`)
      return
    }

    alert("Login successful! Profile auto-created by trigger.")
    console.log("Profile:", profile)
  }

  // -------------------- GOOGLE OAUTH LOGIN --------------------
  const loginWithGoogle = async () => {
    setError(null)
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google" })
    if (error) setError(error.message)
  }

  // -------------------- JSX: LOGIN / SIGNUP FORM --------------------
  return (
    <div className="h-screen flex items-center justify-center bg-gray-100">
      <div className="p-6 border rounded space-y-3 w-80 bg-white shadow-md">

        {/* Form Header */}
        <h1 className="text-xl font-bold text-center">
          {isSignup ? "Signup" : "Login"}
        </h1>

        {/* Error message */}
        {error && <p className="text-red-500 text-sm">{error}</p>}

        {/* Email input */}
        <input
          className="w-full border p-2"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        {/* Password input */}
        <input
          className="w-full border p-2"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {/* Signup / Login Button */}
        {isSignup ? (
          <button
            className="w-full bg-green-500 text-white p-2 hover:bg-green-600"
            onClick={handleSignup}
          >
            Sign Up
          </button>
        ) : (
          <button
            className="w-full bg-blue-500 text-white p-2 hover:bg-blue-600"
            onClick={handleLogin}
          >
            Login
          </button>
        )}

        {/* Toggle between Login and Signup */}
        <button
          className="w-full text-sm text-gray-600 underline"
          onClick={() => setIsSignup(!isSignup)}
        >
          {isSignup ? "Already have an account? Login" : "Need an account? Sign Up"}
        </button>

        {/* Google Login Button (only show on Login form) */}
        {!isSignup && (
          <button
            className="w-full border p-2 hover:bg-gray-100"
            onClick={loginWithGoogle}
          >
            Login with Google
          </button>
        )}
      </div>
    </div>
  )
}
