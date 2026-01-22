import { useEffect, useState } from "react"
import { supabase } from "../lib/supabase"

export default function Profile() {
  const [userId, setUserId] = useState<string | null>(null)
  const [email, setEmail] = useState<string | null>(null)
  const [username, setUsername] = useState<string>("")
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  // Fetch session + profile
  useEffect(() => {
    const fetchProfile = async () => {
      setLoading(true)
      setMessage(null)
      const { data: { session }, error } = await supabase.auth.getSession()
      if (error || !session?.user) {
        setMessage("❌ No active session")
        setLoading(false)
        return
      }

      const uid = session.user.id
      setUserId(uid)
      setEmail(session.user.email ?? null)

      // Fetch username + avatar from profiles table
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

  const saveProfile = async () => {
    if (!userId) return
    setSaving(true)
    setMessage(null)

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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile || !selectedFile.type.startsWith('image/') || selectedFile.size > 5 * 1024 * 1024) {  // 5MB limit
      setMessage('❌ Invalid file: Must be an image under 5MB.')
      return
    }
    setFile(selectedFile)
    if (previewUrl) URL.revokeObjectURL(previewUrl)  // Cleanup old preview
    setPreviewUrl(URL.createObjectURL(selectedFile))
  }

  const uploadAvatar = async () => {
    if (!file || !userId) return
    setUploading(true)
    setMessage(null)

    try {
      const fileExt = file.name.split(".").pop()
      const fileName = `${Date.now()}.${fileExt}`
      const filePath = `${userId}/${fileName}`

      // Upload to avatars bucket
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      // Get public URL
      const { data: urlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath)

      const publicUrl = urlData.publicUrl

      // Update profile with new avatar_url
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

  // Cleanup preview URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  if (loading) {
    return <p className="text-center text-gray-500">Loading profile...</p>
  }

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
            src={avatarUrl}
            alt="Current Avatar"
            className="w-32 h-32 rounded-full border mb-4"
          />
        )}

        <input type="file" accept="image/*" onChange={handleFileChange} />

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

      {/* Feedback */}
      {message && (
        <p className="mt-4 text-center text-sm font-medium">{message}</p>
      )}
    </div>
  )
}