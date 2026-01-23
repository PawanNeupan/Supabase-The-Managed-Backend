import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"  // For URL params
import { supabase } from "../lib/supabase"

type Comment = {
  id: number
  content: string
  user_id: string
  created_at: string
}

type Note = {
  id: number
  content: string
  user_id: string
  created_at: string
  comments: Comment[]  // Added for join
}

export default function Dashboard() {
  const [notes, setNotes] = useState<Note[]>([])
  const [content, setContent] = useState("")
  const [commentContents, setCommentContents] = useState<{ [noteId: number]: string }>({})  // For per-note comment input
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [totalCount, setTotalCount] = useState(0)  // Added for pagination
  const [searchParams, setSearchParams] = useSearchParams()
  const page = parseInt(searchParams.get("page") || "1", 10)
  const notesPerPage = 2  // Adjust as needed
  const from = (page - 1) * notesPerPage
  const to = from + notesPerPage - 1

  const fetchNotes = async () => {
    setError(null)
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError("No user logged in.")
      setLoading(false)
      return
    }

    // Task 2: Single-query join to fetch notes with comments
    const { data, error, count } = await supabase  // Added 'count' to destructuring
      .from("notes")
      .select("*, comments(*)", { count: "exact" })  // Join comments
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .range(from, to)  // Task 3: Pagination range

    if (error) {
      setError(`Failed to fetch notes: ${error.message}`)
    } else {
      setNotes(data || [])
      setTotalCount(count || 0)  // Store the total count
    }
    setLoading(false)
  }

  const addNote = async () => {
    setError(null)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError("No user logged in.")
      return
    }

    const { error } = await supabase.from("notes").insert([
      { content, user_id: user.id }
    ])

    if (error) {
      setError(`Failed to add note: ${error.message}`)
      return
    }

    setContent("")
    fetchNotes()
  }

  const addComment = async (noteId: number) => {
    setError(null)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError("No user logged in.")
      return
    }

    const commentContent = commentContents[noteId]
    if (!commentContent) return

    const { error } = await supabase.from("comments").insert([
      { content: commentContent, note_id: noteId, user_id: user.id }
    ])

    if (error) {
      setError(`Failed to add comment: ${error.message}`)
      return
    }

    setCommentContents({ ...commentContents, [noteId]: "" })
    fetchNotes()  // Refresh to show new comment
  }

  const handlePageChange = (newPage: number) => {
    setSearchParams({ page: newPage.toString() })
  }

  useEffect(() => {
    fetchNotes()
  }, [page])  // Refetch on page change

  if (loading) return <p>Loading notes...</p>

  const totalPages = Math.ceil(totalCount / notesPerPage)  // Use totalCount instead of notes[0].count

  return (
    <div className="p-6 max-w-xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">My Notes</h1>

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

      {/* Pagination */}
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

      {/* <button
        className="mt-6 bg-red-500 text-white p-2 hover:bg-red-600"
        onClick={() => supabase.auth.signOut()}
      >
        Logout
      </button> */}
    </div>
  )
}