// -------------------- React & Supabase --------------------
import { useEffect, useState } from "react"
import { supabase } from "../lib/supabase"

// -------------------- Profile Component --------------------
export default function Profile() {
  // -------------------- STATE --------------------
  const [userId, setUserId] = useState<string | null>(null) // Current user ID
  const [email, setEmail] = useState<string | null>(null) // User email
  const [username, setUsername] = useState<string>("") // Username
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null) // Current avatar URL
  const [file, setFile] = useState<File | null>(null) // Selected file for upload
  const [previewUrl, setPreviewUrl] = useState<string | null>(null) // Preview of selected file
  const [loading, setLoading] = useState(true) // Profile fetch loading
  const [saving, setSaving] = useState(false) // Username saving state
  const [uploading, setUploading] = useState(false) // Avatar uploading state
  const [message, setMessage] = useState<string | null>(null) // Feedback messages

  // -------------------- FETCH USER PROFILE --------------------
  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true)
      setMessage(null)

      // Get current session from Supabase
      const { data: { session }, error } = await supabase.auth.getSession()
      if (error || !session?.user) {
        setMessage("❌ No active session")
        setLoading(false)
        return
      }

      const uid = session.user.id
      setUserId(uid)
      setEmail(session.user.email ?? null)

      // Fetch user profile from 'profiles' table
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("username, avatar_url")
        .eq("id", uid)
        .single()

      if (profileError) {
        setMessage(`❌ Failed to fetch profile: ${profileError.message}`)
      } else {
        setUsername(profile?.username ?? "")
        setAvatarUrl(profile?.avatar_url ?? null)
      }

      setLoading(false)
    }

    fetchProfile()
  }, [])

  // -------------------- SAVE USERNAME --------------------
  const saveProfile = async () => {
    if (!userId) return
    setSaving(true)
    setMessage(null)

    // Update username in 'profiles' table
    const { error } = await supabase
      .from("profiles")
      .update({ username })
      .eq("id", userId)

    if (error) setMessage(`❌ Failed to update profile: ${error.message}`)
    else setMessage("✅ Profile updated successfully!")

    setSaving(false)
  }

  // -------------------- HANDLE FILE SELECTION --------------------
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]

    // Validate file type & size (<5MB)
    if (!selectedFile || !selectedFile.type.startsWith('image/') || selectedFile.size > 5 * 1024 * 1024) {
      setMessage('❌ Invalid file: Must be an image under 5MB.')
      return
    }

    setFile(selectedFile)

    // Clean up previous preview URL
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(URL.createObjectURL(selectedFile))
  }

  // -------------------- UPLOAD AVATAR --------------------
  const uploadAvatar = async () => {
    if (!file || !userId) return
    setUploading(true)
    setMessage(null)

    try {
      const fileExt = file.name.split(".").pop()
      const fileName = `${Date.now()}.${fileExt}`
      const filePath = `${userId}/${fileName}`

      // Upload file to 'avatars' bucket
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      // Get public URL
      const { data: urlData } = supabase.storage.from("avatars").getPublicUrl(filePath)
      const publicUrl = urlData.publicUrl

      // Update profile with new avatar URL
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", userId)

      if (updateError) throw updateError

      setAvatarUrl(publicUrl)
      setMessage("✅ Avatar uploaded and profile updated successfully!")
    } catch (err: any) {
      setMessage(`❌ Error: ${err.message}`)
    } finally {
      setUploading(false)
    }
  }

  // -------------------- CLEANUP --------------------
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  // -------------------- LOADING STATE --------------------
  if (loading) {
    return <p className="text-center text-gray-500 mt-10">Loading profile...</p>
  }

  // -------------------- JSX --------------------
  return (
    <div className="max-w-md mx-auto bg-white shadow-lg rounded-xl p-6 space-y-8 mt-10">
      <h2 className="text-3xl font-bold text-center text-blue-600">Profile</h2>

      {/* Email */}
      {email && (
        <p className="text-gray-600 text-center">
          <span className="font-semibold">Email:</span> {email}
        </p>
      )}

      {/* Username Section */}
      <div className="space-y-2">
        <label className="block text-gray-700 font-medium">Username</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          onClick={saveProfile}
          disabled={saving}
          className={`w-full py-2 mt-2 rounded-lg text-white font-semibold transition-colors
            ${saving ? "bg-blue-300 cursor-not-allowed" : "bg-blue-500 hover:bg-blue-600"}`}
        >
          {saving ? "Saving..." : "Save Username"}
        </button>
      </div>

      {/* Avatar Section */}
      <div className="space-y-2">
        <label className="block text-gray-700 font-medium">Avatar</label>

        {/* Current avatar */}
        {avatarUrl && (
          <img
            src={avatarUrl}
            alt="Current Avatar"
            className="w-32 h-32 mx-auto rounded-full border shadow-sm"
          />
        )}

        {/* File input */}
        <input type="file" accept="image/*" onChange={handleFileChange} className="w-full" />

        {/* Preview */}
        {previewUrl && (
          <div className="mt-4 text-center">
            <p className="text-sm text-gray-500 mb-2">Preview:</p>
            <img
              src={previewUrl}
              alt="Preview"
              className="w-32 h-32 mx-auto rounded-full border shadow-sm"
            />
          </div>
        )}

        {/* Upload button */}
        <button
          onClick={uploadAvatar}
          disabled={uploading}
          className={`w-full py-2 mt-2 rounded-lg text-white font-semibold transition-colors
            ${uploading ? "bg-green-300 cursor-not-allowed" : "bg-green-500 hover:bg-green-600"}`}
        >
          {uploading ? "Uploading..." : "Upload Avatar"}
        </button>
      </div>

      {/* Feedback Message */}
      {message && (
        <p className="text-center text-sm font-medium text-gray-700">{message}</p>
      )}
    </div>
  )
}
