// React hooks for state and side effects
import { useEffect, useState } from "react"

// Supabase client for auth, database, and storage
import { supabase } from "../lib/supabase"

// -------------------- Profile Component --------------------
export default function Profile() {
  // -------------------- STATE --------------------
  const [userId, setUserId] = useState<string | null>(null) // Current user ID
  const [email, setEmail] = useState<string | null>(null) // User email
  const [username, setUsername] = useState<string>("") // User's username
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null) // Current avatar URL
  const [file, setFile] = useState<File | null>(null) // Selected file for upload
  const [previewUrl, setPreviewUrl] = useState<string | null>(null) // Preview of selected file
  const [loading, setLoading] = useState(true) // Loading state for profile fetch
  const [saving, setSaving] = useState(false) // Loading state for username save
  const [uploading, setUploading] = useState(false) // Loading state for avatar upload
  const [message, setMessage] = useState<string | null>(null) // Feedback messages to user

  // -------------------- FETCH SESSION + PROFILE --------------------
  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true)
      setMessage(null) // Clear previous messages

      // Get current session from Supabase auth
      const { data: { session }, error } = await supabase.auth.getSession()

      if (error || !session?.user) {
        setMessage("❌ No active session")
        setLoading(false)
        return
      }

      const uid = session.user.id
      setUserId(uid) // Store user ID
      setEmail(session.user.email ?? null) // Store email

      // Fetch additional profile data from 'profiles' table
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("username, avatar_url") // Columns to fetch
        .eq("id", uid)
        .single() // Expect only one row

      if (profileError) {
        setMessage(`❌ Failed to fetch profile: ${profileError.message}`)
      } else {
        setUsername(profile?.username ?? "") // Set username
        setAvatarUrl(profile?.avatar_url ?? null) // Set avatar
      }

      setLoading(false)
    }

    fetchProfile()
  }, []) // Runs once on component mount

  // -------------------- SAVE USERNAME --------------------
  const saveProfile = async () => {
    if (!userId) return
    setSaving(true)
    setMessage(null)

    // Update 'profiles' table with new username
    const { error } = await supabase
      .from("profiles")
      .update({ username })
      .eq("id", userId)

    if (error) {
      setMessage(`❌ Failed to update profile: ${error.message}`)
    } else {
      setMessage("✅ Profile updated successfully!")
    }

    setSaving(false)
  }

  // -------------------- HANDLE FILE SELECTION --------------------
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]

    // Validate file type and size (image under 5MB)
    if (!selectedFile || !selectedFile.type.startsWith('image/') || selectedFile.size > 5 * 1024 * 1024) {
      setMessage('❌ Invalid file: Must be an image under 5MB.')
      return
    }

    setFile(selectedFile)

    // Cleanup previous preview URL to avoid memory leaks
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(URL.createObjectURL(selectedFile)) // Create preview
  }

  // -------------------- UPLOAD AVATAR TO SUPABASE STORAGE --------------------
  const uploadAvatar = async () => {
    if (!file || !userId) return
    setUploading(true)
    setMessage(null)

    try {
      // Create unique file name
      const fileExt = file.name.split(".").pop()
      const fileName = `${Date.now()}.${fileExt}`
      const filePath = `${userId}/${fileName}`

      // Upload file to 'avatars' bucket
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      // Get public URL of uploaded avatar
      const { data: urlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath)
      const publicUrl = urlData.publicUrl

      // Update user's profile with new avatar URL
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", userId)

      if (updateError) throw updateError

      setAvatarUrl(publicUrl) // Update state
      setMessage("✅ Avatar uploaded and profile updated successfully!")
    } catch (err: any) {
      setMessage(`❌ Error: ${err.message}`)
    } finally {
      setUploading(false)
    }
  }

  // -------------------- CLEANUP PREVIEW URL ON UNMOUNT --------------------
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  // -------------------- LOADING STATE --------------------
  if (loading) {
    return <p className="text-center text-gray-500">Loading profile...</p>
  }

  // -------------------- JSX: PROFILE PAGE --------------------
  return (
    <div className="max-w-md mx-auto bg-white shadow-md rounded-lg p-6 space-y-8">
      <h2 className="text-2xl font-bold">Profile</h2>

      {/* Email */}
      {email && (
        <p className="text-gray-600">
          <span className="font-semibold">Email:</span> {email}
        </p>
      )}

      {/* Username Editor */}
      <div>
        <label className="block mb-2 text-gray-700 font-medium">Username</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full px-3 py-2 border rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={saveProfile}
          disabled={saving}
          className={`mt-3 w-full py-2 px-4 rounded-md text-white font-semibold 
            ${saving ? "bg-blue-300 cursor-not-allowed" : "bg-blue-500 hover:bg-blue-600"}`}
        >
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </div>

      {/* Avatar Upload */}
      <div>
        <label className="block mb-2 text-gray-700 font-medium">Avatar</label>
        {avatarUrl && (
          <img
            src={avatarUrl} // Current avatar
            alt="Current Avatar"
            className="w-32 h-32 rounded-full border mb-4"
          />
        )}

        <input type="file" accept="image/*" onChange={handleFileChange} />

        {/* Preview of new avatar before upload */}
        {previewUrl && (
          <div className="mt-4">
            <p className="text-sm text-gray-600">Preview:</p>
            <img
              src={previewUrl}
              alt="Preview"
              className="w-32 h-32 rounded-full border"
            />
          </div>
        )}

        <button
          onClick={uploadAvatar}
          disabled={uploading}
          className={`mt-3 w-full py-2 px-4 rounded-md text-white font-semibold 
            ${uploading ? "bg-green-300 cursor-not-allowed" : "bg-green-500 hover:bg-green-600"}`}
        >
          {uploading ? "Uploading..." : "Upload Avatar"}
        </button>
      </div>

      {/* Feedback Message */}
      {message && (
        <p className="mt-4 text-center text-sm font-medium">{message}</p>
      )}
    </div>
  )
}
