// -------------------- REACT & SUPABASE --------------------
import { useState } from "react"
import { supabase } from "../lib/supabase"

// -------------------- Login / Signup Component --------------------
export default function Login() {
  // -------------------- STATE --------------------
  const [email, setEmail] = useState("") // Email input
  const [password, setPassword] = useState("") // Password input
  const [isSignup, setIsSignup] = useState(false) // Toggle between Login / Signup
  const [error, setError] = useState<string | null>(null) // Error messages

  // -------------------- SIGNUP FUNCTION --------------------
  const handleSignup = async () => {
    setError(null) // Clear previous errors

    const { error } = await supabase.auth.signUp({ email, password })
    if (error) {
      setError(error.message)
      return
    }

    alert("✅ Signup successful! Please confirm your email before logging in.")
    setIsSignup(false) // Switch to login form
  }

  // -------------------- LOGIN FUNCTION --------------------
  const handleLogin = async () => {
    setError(null)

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

    // Fetch profile from 'profiles' table (assumes trigger creates profile)
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    if (profileError) {
      setError(`Failed to fetch profile: ${profileError.message}`)
      return
    }

    alert("✅ Login successful!")
    console.log("Profile:", profile)
  }

  // // -------------------- GOOGLE OAUTH LOGIN --------------------
  // const loginWithGoogle = async () => {
  //   setError(null)
  //   const { error } = await supabase.auth.signInWithOAuth({ provider: "google" })
  //   if (error) setError(error.message)
  // }

  // -------------------- JSX --------------------
  return (
    <div className="h-screen flex items-center justify-center bg-gray-100">
      {/* Form Container */}
      <div className="w-80 bg-white p-6 rounded-xl shadow-lg space-y-4">

        {/* Header */}
        <h1 className="text-2xl font-bold text-center text-blue-600">
          {isSignup ? "Sign Up" : "Login"}
        </h1>

        {/* Error message */}
        {error && <p className="text-red-500 text-sm text-center">{error}</p>}

        {/* Email Input */}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border border-gray-300 p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-400"
        />

        {/* Password Input */}
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border border-gray-300 p-2 rounded focus:outline-none focus:ring-2 focus:ring-blue-400"
        />

        {/* Primary Action Button */}
        {isSignup ? (
          <button
            onClick={handleSignup}
            className="w-full bg-green-500 text-white py-2 rounded hover:bg-green-600 transition-colors duration-200 font-semibold"
          >
            Sign Up
          </button>
        ) : (
          <button
            onClick={handleLogin}
            className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600 transition-colors duration-200 font-semibold"
          >
            Login
          </button>
        )}

        {/* Toggle Form */}
        <button
          onClick={() => setIsSignup(!isSignup)}
          className="w-full text-sm text-gray-600 underline hover:text-gray-800 transition-colors duration-200"
        >
          {isSignup
            ? "Already have an account? Login"
            : "Need an account? Sign Up"}
        </button>

        
      </div>
    </div>
  )
}
