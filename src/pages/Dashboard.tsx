import { useEffect, useState } from "react"
import { supabase } from "../lib/supabase"

type Note = {
  id: number
  content: string
}

export default function Dashboard() {
  const [notes, setNotes] = useState<Note[]>([])
  const [content, setContent] = useState("")

  const fetchNotes = async () => {
    const { data } = await supabase
      .from("notes")
      .select("*")
      .order("created_at", { ascending: false })

    setNotes(data || [])
  }

  const addNote = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) return

    await supabase.from("notes").insert([
      {
        content,
        user_id: user.id,
      },
    ])

    setContent("")
    fetchNotes()
  }

  useEffect(() => {
    fetchNotes()
  }, [])

  return (
    <div className="p-6 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">My Notes</h1>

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
