// -------------------- IMPORTS --------------------

// React hooks
import { useEffect, useState } from "react"

// React Router hook to get URL parameters (for pagination)
import { useSearchParams } from "react-router-dom"

// Supabase client for authentication and database
import { supabase } from "../lib/supabase"

// -------------------- TYPES --------------------

// Type for comments
type Comment = {
  id: number
  content: string
  user_id: string
  created_at: string
}

// Type for notes (each note can have comments)
type Note = {
  id: number
  content: string
  user_id: string
  created_at: string
  comments: Comment[] // Nested comments array
}

// -------------------- DASHBOARD COMPONENT --------------------
export default function Dashboard() {
  // ---------- STATE ----------

  const [notes, setNotes] = useState<Note[]>([]) // List of notes
  const [content, setContent] = useState("") // Input for new note
  const [commentContents, setCommentContents] = useState<{ [noteId: number]: string }>({}) // Per-note comment input
  const [error, setError] = useState<string | null>(null) // Error messages
  const [loading, setLoading] = useState(true) // Loading state for fetching notes
  const [totalCount, setTotalCount] = useState(0) // Total number of notes for pagination

  // ---------- PAGINATION ----------

  const [searchParams, setSearchParams] = useSearchParams() // URL query params
  const page = parseInt(searchParams.get("page") || "1", 10) // Current page number
  const notesPerPage = 2 // Notes per page
  const from = (page - 1) * notesPerPage // Start index for pagination
  const to = from + notesPerPage - 1 // End index for pagination

  // -------------------- FETCH NOTES --------------------
  const fetchNotes = async () => {
    setError(null) // Clear previous error
    setLoading(true) // Show loading spinner

    // Get the currently logged-in user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError("No user logged in.") // Stop if not logged in
      setLoading(false)
      return
    }

    // Fetch notes for the current user
    // Includes comments (join) and total count for pagination
    const { data, error, count } = await supabase
      .from("notes")
      .select("*, comments(*)", { count: "exact" }) // Join comments
      .eq("user_id", user.id) // Only user's notes
      .order("created_at", { ascending: false }) // Newest first
      .range(from, to) // Pagination

    if (error) setError(`Failed to fetch notes: ${error.message}`)
    else {
      setNotes(data || []) // Store notes
      setTotalCount(count || 0) // Store total notes for pages
    }

    setLoading(false) // Done loading
  }

  // -------------------- ADD NOTE --------------------
  const addNote = async () => {
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return setError("No user logged in.")
    if (!content.trim()) return // Prevent empty notes

    // Insert a new note
    const { error } = await supabase.from("notes").insert([{ content, user_id: user.id }])
    if (error) return setError(`Failed to add note: ${error.message}`)

    setContent("") // Clear input box
    fetchNotes() // Refresh notes list
  }

  // -------------------- ADD COMMENT --------------------
  const addComment = async (noteId: number) => {
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return setError("No user logged in.")

    const commentContent = commentContents[noteId]
    if (!commentContent?.trim()) return // Prevent empty comments

    // Insert new comment
    const { error } = await supabase.from("comments").insert([
      { content: commentContent, note_id: noteId, user_id: user.id }
    ])
    if (error) return setError(`Failed to add comment: ${error.message}`)

    setCommentContents({ ...commentContents, [noteId]: "" }) // Clear comment input
    fetchNotes() // Refresh notes with new comment
  }

  // -------------------- PAGINATION HANDLER --------------------
  const handlePageChange = (newPage: number) => setSearchParams({ page: newPage.toString() }) // Update ?page= in URL

  // -------------------- EFFECTS --------------------
  // Fetch notes whenever page changes
  useEffect(() => { fetchNotes() }, [page])

  if (loading) return <p className="text-center mt-20 text-gray-500">Loading notes...</p>

  const totalPages = Math.ceil(totalCount / notesPerPage)

  // -------------------- JSX --------------------
  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-center text-gray-800">My Notes Dashboard</h1>

      {/* Show error message */}
      {error && <p className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</p>}

      {/* Add Note Input */}
      <div className="flex gap-2 mb-6">
        <input
          className="flex-1 border rounded-lg p-3 focus:ring-2 focus:ring-blue-400 focus:outline-none shadow-sm"
          placeholder="Write a new note..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <button
          className="bg-blue-600 text-white px-5 rounded-lg hover:bg-blue-700 transition-shadow shadow-md"
          onClick={addNote}
        >
          Add
        </button>
      </div>

      {/* Notes List */}
      <ul className="space-y-6">
        {notes.map((note) => (
          <li key={note.id} className="bg-white p-5 rounded-xl shadow hover:shadow-lg transition-shadow">
            {/* Note content */}
            <p className="text-gray-800 text-lg font-medium mb-2">{note.content}</p>
            <small className="text-gray-400 block mb-3">{new Date(note.created_at).toLocaleString()}</small>

            {/* Comments Section */}
            <div className="border-t pt-3">
              <h4 className="text-gray-600 font-semibold mb-2">Comments</h4>

              {/* List of comments */}
              <ul className="space-y-2 mb-2">
                {note.comments?.length
                  ? note.comments.map((c) => (
                      <li key={c.id} className="text-gray-700 text-sm px-3 py-1 bg-gray-50 rounded">
                        {c.content}
                        <small className="block text-gray-400 text-xs">{new Date(c.created_at).toLocaleString()}</small>
                      </li>
                    ))
                  : <li className="text-gray-400 text-sm">No comments yet.</li>}
              </ul>

              {/* Add Comment Input */}
              <div className="flex gap-2">
                <input
                  className="flex-1 border rounded-lg p-2 text-sm focus:ring-2 focus:ring-green-400 focus:outline-none"
                  placeholder="Add a comment..."
                  value={commentContents[note.id] || ""}
                  onChange={(e) => setCommentContents({ ...commentContents, [note.id]: e.target.value })}
                />
                <button
                  className="bg-green-600 text-white px-4 rounded-lg hover:bg-green-700 transition-shadow shadow-md text-sm"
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
      <div className="flex justify-center items-center gap-4 mt-8">
        <button
          className="bg-gray-300 text-gray-700 px-4 py-2 rounded hover:bg-gray-400 disabled:opacity-50"
          disabled={page <= 1}
          onClick={() => handlePageChange(page - 1)}
        >
          Previous
        </button>
        <span className="text-gray-600">Page {page} of {totalPages || 1}</span>
        <button
          className="bg-gray-300 text-gray-700 px-4 py-2 rounded hover:bg-gray-400 disabled:opacity-50"
          disabled={page >= totalPages}
          onClick={() => handlePageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  )
}
