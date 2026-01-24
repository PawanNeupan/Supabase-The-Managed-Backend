// -------------------- IMPORTS --------------------

// React hooks
import { useEffect, useState } from "react"

// React Router hook to get URL parameters (for pagination)
import { useSearchParams } from "react-router-dom"

// Supabase client
import { supabase } from "../lib/supabase"

// -------------------- TYPES --------------------

// Comment type
type Comment = {
  id: number
  content: string
  user_id: string
  created_at: string
}

// Note type (with nested comments)
type Note = {
  id: number
  content: string
  user_id: string
  created_at: string
  comments: Comment[]
}

// -------------------- DASHBOARD --------------------
export default function Dashboard() {
  // ---------- STATE ----------
  const [notes, setNotes] = useState<Note[]>([])
  const [content, setContent] = useState("")
  const [commentContents, setCommentContents] = useState<{ [key: number]: string }>({})
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [totalCount, setTotalCount] = useState(0)

  // ---------- PAGINATION ----------
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parseInt(searchParams.get("page") || "1", 10)
  const notesPerPage = 2
  const from = (page - 1) * notesPerPage
  const to = from + notesPerPage - 1

  // -------------------- FETCH NOTES --------------------
  const fetchNotes = async () => {
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError("No user logged in.")
      return
    }

    const { data, error, count } = await supabase
      .from("notes")
      .select("*, comments(*)", { count: "exact" })
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(from, to)

    if (error) {
      setError(error.message)
    } else {
      setNotes(data || [])
      setTotalCount(count || 0)
    }

    setLoading(false) // ✅ only initial load
  }

  // -------------------- ADD NOTE (OPTIMISTIC) --------------------
  const addNote = async () => {
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !content.trim()) return

    // Temporary note
    const tempNote: Note = {
      id: Date.now(),
      content,
      user_id: user.id,
      created_at: new Date().toISOString(),
      comments: []
    }

    // Show instantly
    setNotes((prev) => [tempNote, ...prev])
    setContent("")

    // Insert to DB
    const { error } = await supabase
      .from("notes")
      .insert([{ content, user_id: user.id }])

    // Rollback if failed
    if (error) {
      setError(error.message)
      setNotes((prev) => prev.filter((n) => n.id !== tempNote.id))
    }
  }

  // -------------------- ADD COMMENT (OPTIMISTIC) --------------------
  const addComment = async (noteId: number) => {
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    const commentText = commentContents[noteId]

    if (!user || !commentText?.trim()) return

    const tempComment: Comment = {
      id: Date.now(),
      content: commentText,
      user_id: user.id,
      created_at: new Date().toISOString()
    }

    // Show instantly
    setNotes((prev) =>
      prev.map((note) =>
        note.id === noteId
          ? { ...note, comments: [...note.comments, tempComment] }
          : note
      )
    )

    setCommentContents({ ...commentContents, [noteId]: "" })

    // Insert to DB
    const { error } = await supabase.from("comments").insert([
      { content: commentText, note_id: noteId, user_id: user.id }
    ])

    // Rollback if failed
    if (error) {
      setError(error.message)
      setNotes((prev) =>
        prev.map((note) =>
          note.id === noteId
            ? {
                ...note,
                comments: note.comments.filter((c) => c.id !== tempComment.id)
              }
            : note
        )
      )
    }
  }

  // -------------------- PAGINATION --------------------
  const handlePageChange = (newPage: number) =>
    setSearchParams({ page: newPage.toString() })

  // -------------------- EFFECT --------------------
  useEffect(() => {
    fetchNotes()
  }, [page])

  if (loading) {
    return <p className="text-center mt-20 text-gray-500">Loading notes...</p>
  }

  const totalPages = Math.ceil(totalCount / notesPerPage)

  // -------------------- JSX --------------------
  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold text-center mb-6">My Notes Dashboard</h1>

      {error && <p className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</p>}

      {/* Add Note */}
      <div className="flex gap-2 mb-6">
        <input
          className="flex-1 border rounded-lg p-3"
          placeholder="Write a new note..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <button
          className="bg-blue-600 text-white px-5 rounded-lg hover:bg-blue-700"
          onClick={addNote}
        >
          Add
        </button>
      </div>

      {/* Notes */}
      <ul className="space-y-6">
        {notes.map((note) => (
          <li key={note.id} className="bg-white p-5 rounded-xl shadow">
            <p className="font-medium text-lg">{note.content}</p>
            <small className="text-gray-400">
              {new Date(note.created_at).toLocaleString()}
            </small>

            {/* Comments */}
            <div className="border-t mt-3 pt-3">
              <h4 className="font-semibold text-gray-600 mb-2">Comments</h4>

              <ul className="space-y-2 mb-2">
                {note.comments.length ? (
                  note.comments.map((c) => (
                    <li key={c.id} className="bg-gray-50 p-2 rounded text-sm">
                      {c.content}
                    </li>
                  ))
                ) : (
                  <li className="text-gray-400 text-sm">No comments yet</li>
                )}
              </ul>

              <div className="flex gap-2">
                <input
                  className="flex-1 border rounded p-2 text-sm"
                  placeholder="Add a comment..."
                  value={commentContents[note.id] || ""}
                  onChange={(e) =>
                    setCommentContents({
                      ...commentContents,
                      [note.id]: e.target.value
                    })
                  }
                />
                <button
                  className="bg-green-600 text-white px-4 rounded text-sm"
                  onClick={() => addComment(note.id)}
                >
                  Comment
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* Pagination */}
      <div className="flex justify-center gap-4 mt-8">
        <button
          disabled={page <= 1}
          onClick={() => handlePageChange(page - 1)}
          className="px-4 py-2 bg-gray-300 rounded disabled:opacity-50"
        >
          Previous
        </button>
        <span>
          Page {page} of {totalPages || 1}
        </span>
        <button
          disabled={page >= totalPages}
          onClick={() => handlePageChange(page + 1)}
          className="px-4 py-2 bg-gray-300 rounded disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  )
}
