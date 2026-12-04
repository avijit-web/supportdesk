import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const STORAGE_BUCKET = "avatars";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const MAX_FILE_SIZE = 2 * 1024 * 1024;

export default function Profile() {
  const { user } = useAuth();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewObjectUrlRef = useRef<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Load profile information
  useEffect(() => {
    async function loadProfile() {
      if (!user) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, avatar_url")
        .eq("id", user.id)
        .single();

      if (error) {
        setError(error.message);
      } else {
        setFullName(data.full_name ?? "");
        setAvatarUrl(data.avatar_url ?? "");
      }

      setLoading(false);
    }

    loadProfile();
  }, [user]);

  // Clean up temporary preview URL
  useEffect(() => {
    return () => {
      if (previewObjectUrlRef.current) {
        URL.revokeObjectURL(previewObjectUrlRef.current);
      }
    };
  }, []);

  // Select profile picture
  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) return;

    setMessage("");
    setError("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Please select a JPG, PNG, or WebP image.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Image size must be less than 2 MB.");
      e.target.value = "";
      return;
    }

    if (previewObjectUrlRef.current) {
      URL.revokeObjectURL(previewObjectUrlRef.current);
    }

    previewObjectUrlRef.current = URL.createObjectURL(file);
    setAvatarFile(file);
  }

  // Upload profile picture
  //   async function handleAvatarUpload() {
  //     if (!user || !avatarFile) return;

  //     setUploading(true);
  //     setMessage("");
  //     setError("");

  //     let uploadedFilePath: string | null = null;

  //     try {
  //       const fileExt = avatarFile.name.split(".").pop()?.toLowerCase() || "jpg";

  //       const filePath = `${user.id}/${crypto.randomUUID()}.${fileExt}`;
  //       uploadedFilePath = filePath;

  //       // Upload image to Storage
  //       const { error: uploadError } = await supabase.storage
  //         .from(STORAGE_BUCKET)
  //         .upload(filePath, avatarFile, {
  //           contentType: avatarFile.type,
  //           upsert: false,
  //         });

  //       if (uploadError) throw uploadError;

  //       // Get public image URL
  //       const { data: publicUrlData } = supabase.storage
  //         .from(STORAGE_BUCKET)
  //         .getPublicUrl(filePath);

  //       const publicUrl = publicUrlData.publicUrl;

  //       // Save URL in profiles table
  //       const { data: updatedProfile, error: updateError } = await supabase
  //         .from("profiles")
  //         .update({ avatar_url: publicUrl })
  //         .eq("id", user.id)
  //         .select("avatar_url")
  //         .single();

  //       if (updateError) throw updateError;

  //       if (!updatedProfile?.avatar_url) {
  //         throw new Error("Profile picture URL was not saved.");
  //       }

  //       // Update local state
  //       setAvatarUrl(updatedProfile.avatar_url);
  //       setAvatarFile(null);

  //       if (previewObjectUrlRef.current) {
  //         URL.revokeObjectURL(previewObjectUrlRef.current);
  //         previewObjectUrlRef.current = null;
  //       }

  //       if (fileInputRef.current) {
  //         fileInputRef.current.value = "";
  //       }

  //       // Keep current Navbar metadata synchronized
  //       const { error: authError } = await supabase.auth.updateUser({
  //         data: {
  //           avatar_url: publicUrl,
  //         },
  //       });

  //       if (authError) {
  //         console.error("Auth metadata update failed:", authError.message);
  //       }

  //       setMessage("Profile picture updated successfully.");
  //     } catch (err) {
  //       // Remove uploaded file if database update failed
  //       if (uploadedFilePath) {
  //         await supabase.storage.from(STORAGE_BUCKET).remove([uploadedFilePath]);
  //       }

  //       setError(
  //         err instanceof Error
  //           ? err.message
  //           : "Failed to upload profile picture.",
  //       );
  //     } finally {
  //       setUploading(false);
  //     }
  //   }

  async function handleAvatarUpload() {
    if (!user || !avatarFile) {
      console.log("Missing user or selected file:", {
        user,
        avatarFile,
      });
      return;
    }

    setUploading(true);
    setMessage("");
    setError("");

    try {
      const fileExt = avatarFile.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${user.id}/${crypto.randomUUID()}.${fileExt}`;

      console.log("1. Starting upload");
      console.log("Bucket:", STORAGE_BUCKET);
      console.log("File path:", filePath);
      console.log("File:", avatarFile.name, avatarFile.size, avatarFile.type);

      const { data, error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(filePath, avatarFile, {
          contentType: avatarFile.type,
          upsert: false,
        });

      console.log("2. Upload response:", { data, uploadError });

      if (uploadError) {
        throw new Error(`Storage error: ${uploadError.message}`);
      }

      const { data: publicUrlData } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(filePath);

      const publicUrl = publicUrlData.publicUrl;

      console.log("3. Public URL:", publicUrl);

      const { data: updatedProfile, error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", user.id)
        .select("avatar_url")
        .single();

      console.log("4. Database response:", { updatedProfile, updateError });

      if (updateError) {
        throw new Error(`Profile database error: ${updateError.message}`);
      }

      if (!updatedProfile) {
        throw new Error("No profile row was updated.");
      }

      setAvatarUrl(updatedProfile.avatar_url);
      setAvatarFile(null);

      const { error: authError } = await supabase.auth.updateUser({
        data: { avatar_url: publicUrl },
      });

      if (authError) {
        console.error("Auth metadata error:", authError);
      }

      setMessage("Profile picture uploaded successfully.");
    } catch (err) {
      console.error("AVATAR UPLOAD FAILED:", err);

      setError(err instanceof Error ? err.message : "Unknown upload error.");
    } finally {
      setUploading(false);
    }
  }

  // Update full name
  async function handleSaveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!user) return;

    const trimmedName = fullName.trim();

    if (!trimmedName) {
      setError("Full name cannot be empty.");
      return;
    }

    setSaving(true);
    setMessage("");
    setError("");

    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ full_name: trimmedName })
        .eq("id", user.id)
        .select("id")
        .single();

      if (updateError) throw updateError;

      // Synchronize Auth metadata for Navbar
      const { error: authError } = await supabase.auth.updateUser({
        data: {
          full_name: trimmedName,
        },
      });

      if (authError) {
        console.error("Auth metadata update failed:", authError.message);
      }

      setFullName(trimmedName);
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  const previewUrl =
    avatarFile && previewObjectUrlRef.current
      ? previewObjectUrlRef.current
      : avatarUrl;

  if (loading) {
    return <div className="p-6">Loading profile...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Edit Profile</h1>
        <p className="text-sm text-muted-foreground">
          Manage your personal information and profile picture.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile Information</CardTitle>
          <CardDescription>Update your account details.</CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Profile picture */}
          <div className="space-y-3">
            <Label>Profile Picture</Label>

            <div className="flex flex-wrap items-center gap-5">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Profile"
                  className="h-24 w-24 rounded-full border object-cover"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full border bg-muted text-2xl font-semibold">
                  {(fullName || user?.email || "U").charAt(0).toUpperCase()}
                </div>
              )}

              <div className="space-y-2">
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="max-w-xs"
                />

                <p className="text-xs text-muted-foreground">
                  JPG, PNG or WebP. Maximum size: 2 MB.
                </p>

                <Button
                  type="button"
                  size="sm"
                  onClick={handleAvatarUpload}
                  disabled={!avatarFile || uploading}
                >
                  {uploading ? "Uploading..." : "Upload Picture"}
                </Button>
              </div>
            </div>
          </div>

          <div className="border-t" />

          {/* Personal information */}
          <form onSubmit={handleSaveProfile} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <Input
                id="email"
                type="email"
                value={user?.email ?? ""}
                disabled
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                type="text"
                placeholder="Enter your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                maxLength={100}
                required
              />
            </div>

            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}

            {message && (
              <p className="text-sm text-green-600" role="status">
                {message}
              </p>
            )}

            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
