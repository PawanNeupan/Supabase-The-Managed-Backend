import { useState } from "react"
import { supabase } from "../lib/supabase"

export default function Login() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isSignup, setIsSignup] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Sign up using email + password
  const handleSignup = async () => {
    setError(null)
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) {
      setError(error.message)
      return
    }
    alert("Signup successful! Please confirm your email before logging in.")
    setIsSignup(false)
  }

  // Login and fetch profile (auto-created by trigger)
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

    // Fetch profile row (already created by trigger)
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

  // Login using Google OAuth
  const loginWithGoogle = async () => {
    setError(null)
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google" })
    if (error) setError(error.message)
  }

  return (
    <div className="h-screen flex items-center justify-center bg-gray-100">
      <div className="p-6 border rounded space-y-3 w-80 bg-white shadow-md">
        <h1 className="text-xl font-bold text-center">
          {isSignup ? "Signup" : "Login"}
        </h1>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <input
          className="w-full border p-2"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          className="w-full border p-2"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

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

        <button
          className="w-full text-sm text-gray-600 underline"
          onClick={() => setIsSignup(!isSignup)}
        >
          {isSignup ? "Already have an account? Login" : "Need an account? Sign Up"}
        </button>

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