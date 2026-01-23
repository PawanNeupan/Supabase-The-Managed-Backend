// React hooks for state and side effects
import { useEffect, useState } from "react"

// React Router hook for getting URL query parameters (used for pagination)
import { useSearchParams } from "react-router-dom"

// Supabase client for auth, database
import { supabase } from "../lib/supabase"

// -------------------- TYPES --------------------
// Type for comments on notes
type Comment = {
  id: number
  content: string
  user_id: string
  created_at: string
}

// Type for notes, including joined comments
type Note = {
  id: number
  content: string
  user_id: string
  created_at: string
  comments: Comment[] // Nested comments
}

// -------------------- Dashboard Component --------------------
export default function Dashboard() {
  // State
  const [notes, setNotes] = useState<Note[]>([]) // List of notes
  const [content, setContent] = useState("") // Input for new note
  const [commentContents, setCommentContents] = useState<{ [noteId: number]: string }>({}) // Per-note comment input
  const [error, setError] = useState<string | null>(null) // Error messages
  const [loading, setLoading] = useState(true) // Loading state for notes
  const [totalCount, setTotalCount] = useState(0) // Total notes count for pagination

  // React Router search params (e.g., ?page=2)
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parseInt(searchParams.get("page") || "1", 10) // Current page number
  const notesPerPage = 2 // Notes per page
  const from = (page - 1) * notesPerPage
  const to = from + notesPerPage - 1

  // -------------------- FETCH NOTES --------------------
  const fetchNotes = async () => {
    setError(null)
    setLoading(true)

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError("No user logged in.")
      setLoading(false)
      return
    }

    // Fetch notes with joined comments for the current user
    const { data, error, count } = await supabase
      .from("notes")
      .select("*, comments(*)", { count: "exact" }) // Join comments and get total count
      .eq("user_id", user.id) // Only current user's notes
      .order("created_at", { ascending: false }) // Latest notes first
      .range(from, to) // Pagination range

    if (error) {
      setError(`Failed to fetch notes: ${error.message}`)
    } else {
      setNotes(data || [])
      setTotalCount(count || 0) // Store total notes count
    }

    setLoading(false)
  }

  // -------------------- ADD NOTE --------------------
  const addNote = async () => {
    setError(null)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError("No user logged in.")
      return
    }

    // Insert new note
    const { error } = await supabase.from("notes").insert([
      { content, user_id: user.id }
    ])

    if (error) {
      setError(`Failed to add note: ${error.message}`)
      return
    }

    setContent("") // Clear input
    fetchNotes() // Refresh notes list
  }

  // -------------------- ADD COMMENT --------------------
  const addComment = async (noteId: number) => {
    setError(null)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError("No user logged in.")
      return
    }

    const commentContent = commentContents[noteId]
    if (!commentContent) return

    // Insert comment
    const { error } = await supabase.from("comments").insert([
      { content: commentContent, note_id: noteId, user_id: user.id }
    ])

    if (error) {
      setError(`Failed to add comment: ${error.message}`)
      return
    }

    // Clear input for this note
    setCommentContents({ ...commentContents, [noteId]: "" })
    fetchNotes() // Refresh notes with new comment
  }

  // -------------------- PAGINATION --------------------
  const handlePageChange = (newPage: number) => {
    setSearchParams({ page: newPage.toString() }) // Update URL ?page=
  }

  // Refetch notes whenever page changes
  useEffect(() => {
    fetchNotes()
  }, [page])

  if (loading) return <p>Loading notes...</p>

  const totalPages = Math.ceil(totalCount / notesPerPage)

  // -------------------- JSX --------------------
  return (
    <div className="p-6 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">My Notes</h1>

      {/* Error message */}
      {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

      {/* Add Note */}
      <input
        className="border p-2 w-full"
        placeholder="Write a note..."
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <button
        className="bg-blue-500 text-white p-2 mt-2 hover:bg-blue-600"
        onClick={addNote}
      >
        Add Note
      </button>

      {/* Notes List with Comments */}
      <ul className="mt-4 space-y-4">
        {notes.map((note) => (
          <li key={note.id} className="border p-4">
            <p className="font-semibold">{note.content}</p>
            <small className="text-gray-500">{new Date(note.created_at).toLocaleString()}</small>

            {/* Comments Section */}
            <div className="mt-2">
              <h4 className="text-sm font-medium">Comments:</h4>
              <ul className="ml-4 space-y-1">
                {note.comments?.map((comment) => (
                  <li key={comment.id} className="text-sm text-gray-700">
                    {comment.content} <small>({new Date(comment.created_at).toLocaleString()})</small>
                  </li>
                )) || <li className="text-sm text-gray-500">No comments yet.</li>}
              </ul>

              {/* Add Comment */}
              <input
                className="border p-1 w-full mt-2 text-sm"
                placeholder="Add a comment..."
                value={commentContents[note.id] || ""}
                onChange={(e) => setCommentContents({ ...commentContents, [note.id]: e.target.value })}
              />
              <button
                className="bg-green-500 text-white p-1 mt-1 text-sm hover:bg-green-600"
                onClick={() => addComment(note.id)}
              >
                Add Comment
              </button>
            </div>
          </li>
        ))}
      </ul>

      {/* Pagination Controls */}
      <div className="mt-6 flex justify-between">
        <button
          className="bg-gray-500 text-white p-2 disabled:opacity-50 hover:bg-gray-600"
          disabled={page <= 1}
          onClick={() => handlePageChange(page - 1)}
        >
          Previous
        </button>
        <span>Page {page} of {totalPages || 1}</span>
        <button
          className="bg-gray-500 text-white p-2 disabled:opacity-50 hover:bg-gray-600"
          disabled={page >= totalPages}
          onClick={() => handlePageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  )
}
