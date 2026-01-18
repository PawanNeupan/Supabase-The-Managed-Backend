import { useState } from "react"
import { supabase } from "../lib/supabase"

export default function Login() {
  const [email, setEmail] = useState("")      // Track email input
  const [password, setPassword] = useState("") // Track password input

  // Sign up using email + password
  const handleSignup = async () => {
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) return alert(error.message)
    alert("Signup successful! You can now login.")
  }

  // Login using email + password
  const handleLogin = async () => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return alert(error.message)
    alert("Login successful!")
    console.log("User session:", data.session) // Logs the current session
  }

  // Login using Google OAuth
  const loginWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google" })
    if (error) return alert(error.message)
  }

  return (
    <div className="h-screen flex items-center justify-center bg-gray-100">
      <div className="p-6 border rounded space-y-3 w-80 bg-white shadow-md">
        <h1 className="text-xl font-bold text-center">Login</h1>

        {/* Email input */}
        <input
          className="w-full border p-2"
          placeholder="Email"
          onChange={(e) => setEmail(e.target.value)}
        />

        {/* Password input */}
        <input
          className="w-full border p-2"
          type="password"
          placeholder="Password"
          onChange={(e) => setPassword(e.target.value)}
        />

        {/* Sign Up button */}
        <button
          className="w-full bg-gray-500 text-white p-2 hover:bg-gray-600"
          onClick={handleSignup}
        >
          Sign Up
        </button>

        {/* Login button */}
        <button
          className="w-full bg-blue-500 text-white p-2 hover:bg-blue-600"
          onClick={handleLogin}
        >
          Login
        </button>

        {/* Google OAuth login button */}
        <button
          className="w-full border p-2 hover:bg-gray-100"
          onClick={loginWithGoogle}
        >
          Login with Google
        </button>
      </div>
    </div>
  )
}
