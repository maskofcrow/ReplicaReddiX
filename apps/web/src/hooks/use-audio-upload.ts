'use client';

import { useState, useCallback } from 'react';
import { mediaApi } from '../lib/api/endpoints';

interface UploadState {
  progress: number;
  fileUrl: string | null;
  error: string | null;
  uploading: boolean;
}

export function useAudioUpload() {
  const [state, setState] = useState<UploadState>({
    progress: 0,
    fileUrl: null,
    error: null,
    uploading: false,
  });

  const upload = useCallback(async (file: File): Promise<string | null> => {
    if (!file.type.startsWith('audio/')) {
      setState((s) => ({ ...s, error: 'Only audio files are allowed' }));
      return null;
    }

    // 10 minutes max
    setState({ progress: 0, fileUrl: null, error: null, uploading: true });

    try {
      const { uploadUrl, fileUrl } = await mediaApi.getUploadUrl(file.type, 'audio');

      // Upload directly to S3
      const res = await mediaApi.uploadToS3(uploadUrl, file);
      if (!res.ok) throw new Error('Upload failed');

      setState({ progress: 100, fileUrl, error: null, uploading: false });
      return fileUrl;
    } catch (err: any) {
      setState({ progress: 0, fileUrl: null, error: err.message, uploading: false });
      return null;
    }
  }, []);

  const reset = useCallback(() => {
    setState({ progress: 0, fileUrl: null, error: null, uploading: false });
  }, []);

  return { ...state, upload, reset };
}
