import { useEffect, useState } from "react"
import { supabase } from "../lib/supabase"

type Note = {
  id: number
  content: string
}

export default function Dashboard() {
  const [notes, setNotes] = useState<Note[]>([])
  const [content, setContent] = useState("")
  const [error, setError] = useState<string | null>(null)

  const fetchNotes = async () => {
    setError(null)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError("No user logged in.")
      return
    }

    const { data, error } = await supabase
      .from("notes")
      .select("*")
      .eq("user_id", user.id)  // Filter by user to fix privacy issue
      .order("created_at", { ascending: false })

    if (error) {
      setError(`Failed to fetch notes: ${error.message}`)
      return
    }
    setNotes(data || [])
  }

  const addNote = async () => {
    setError(null)
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setError("No user logged in.")
      return
    }

    const { error } = await supabase.from("notes").insert([
      {
        content,
        user_id: user.id,
      },
    ])

    if (error) {
      setError(`Failed to add note: ${error.message}`)
      return
    }

    setContent("")
    fetchNotes()
  }

  useEffect(() => {
    fetchNotes()
  }, [])

  return (
    <div className="p-6 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">My Notes</h1>

      {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

      <input
        className="border p-2 w-full"
        placeholder="Write a note..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />

      <button
        className="bg-blue-500 text-white p-2 mt-2"
        onClick={addNote}
      >
        Add Note
      </button>

      <ul className="mt-4 space-y-2">
        {notes.map((note) => (
          <li key={note.id} className="border p-2">
            {note.content}
          </li>
        ))}
      </ul>

      <button
        className="mt-6 bg-red-500 text-white p-2"
        onClick={() => supabase.auth.signOut()}
      >
        Logout
      </button>
    </div>
  )
}