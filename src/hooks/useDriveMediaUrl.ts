import { useEffect, useState } from "react";
import { fetchDriveMediaBlobUrl } from "../lib/driveClient";

export function useDriveMediaUrl(
  driveFileId: string | null | undefined,
  accessToken: string | null | undefined,
): { objectUrl: string | null; loading: boolean; error: string | null } {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!driveFileId || !accessToken) {
      setObjectUrl(null);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;
    setLoading(true);
    setError(null);

    fetchDriveMediaBlobUrl(driveFileId, accessToken)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setObjectUrl(url);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) {
          return;
        }
        setObjectUrl(null);
        setLoading(false);
        setError(err instanceof Error ? err.message : "Chargement Drive impossible.");
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [driveFileId, accessToken]);

  return { objectUrl, loading, error };
}
