

import './index.css'
import Login from "./pages/Login"
import Dashboard from "./pages/Dashboard"
import { useUser } from "./context/UserContext"

export default function App() {
  const { session, loading } = useUser()

  if (loading) return <p>Loading...</p>

  return session ? <Dashboard /> : <Login />
}

