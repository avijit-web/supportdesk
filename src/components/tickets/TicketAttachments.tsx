import { useEffect, useState } from "react";
import { Download, Paperclip, Upload, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Attachment = {
  id: string;
  ticket_id: string;
  uploaded_by: string;
  bucket_name: string;
  storage_path: string;
  file_name: string;
  content_type: string;
  size_bytes: number;
  created_at: string;
};

type Props = {
  ticketId: string;
};

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

export default function TicketAttachments({ ticketId }: Props) {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchAttachments = async () => {
    const { data, error } = await supabase
      .from("ticket_attachments")
      .select("*")
      .eq("ticket_id", ticketId)
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      return;
    }

    setAttachments((data ?? []) as Attachment[]);
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await fetchAttachments();
      setLoading(false);
    };

    load();
  }, [ticketId]);

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("This file type is not allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("File size cannot exceed 10 MB.");
      event.target.value = "";
      return;
    }

    setUploading(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("You must be logged in to upload files.");
      }

      const safeFileName = file.name.replace(/[^\w.-]/g, "_");

      const storagePath = `${ticketId}/${crypto.randomUUID()}-${safeFileName}`;

      // 1. Upload file to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from("ticket-attachments")
        .upload(storagePath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      // 2. Save file metadata in the database
      const { error: insertError } = await supabase
        .from("ticket_attachments")
        .insert({
          ticket_id: ticketId,
          uploaded_by: user.id,
          bucket_name: "ticket-attachments",
          storage_path: storagePath,
          file_name: file.name,
          content_type: file.type,
          size_bytes: file.size,
        });

      if (insertError) {
        throw new Error(
          `File uploaded, but metadata could not be saved: ${insertError.message}`,
        );
      }

      setSuccess("Attachment uploaded successfully.");

      await fetchAttachments();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const handleDownload = async (attachment: Attachment) => {
    setError("");

    const { data, error } = await supabase.storage
      .from(attachment.bucket_name)
      .createSignedUrl(attachment.storage_path, 60);

    if (error || !data?.signedUrl) {
      setError(error?.message || "Could not generate download link.");
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    }

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="rounded-lg border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Paperclip className="h-5 w-5" />
          <h3 className="font-semibold">Attachments</h3>
          <span className="text-sm text-muted-foreground">
            ({attachments.length})
          </span>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}

          {uploading ? "Uploading..." : "Upload file"}

          <input
            type="file"
            className="hidden"
            accept={ALLOWED_TYPES.join(",")}
            onChange={handleUpload}
            disabled={uploading}
          />
        </label>
      </div>

      <p className="mb-4 text-xs text-muted-foreground">
        Maximum file size: 10 MB.
      </p>

      {error && <p className="mb-3 text-sm text-destructive">{error}</p>}

      {success && <p className="mb-3 text-sm text-green-600">{success}</p>}

      {loading ? (
        <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading attachments...
        </div>
      ) : attachments.length === 0 ? (
        <p className="py-4 text-sm text-muted-foreground">
          No attachments uploaded yet.
        </p>
      ) : (
        <div className="space-y-3">
          {attachments.map((attachment) => (
            <div
              key={attachment.id}
              className="flex items-center justify-between gap-3 rounded-md border p-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {attachment.file_name}
                </p>

                <p className="text-xs text-muted-foreground">
                  {formatSize(attachment.size_bytes)} ·{" "}
                  {new Date(attachment.created_at).toLocaleString()}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleDownload(attachment)}
                className="shrink-0 rounded-md p-2 hover:bg-muted"
                title="Download attachment"
              >
                <Download className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
