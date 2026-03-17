'use client';

import { useState, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Mic, X, ImageIcon, Hash, Loader2, Search, Scissors } from 'lucide-react';
import { postsApi, topicsApi, mediaApi } from '../../lib/api/endpoints';
import { useAudioUpload } from '../../hooks/use-audio-upload';
import { useAuthStore } from '../../store/slices/auth.store';
import { useToastStore } from '../../store/slices/toast.store';
import { PostType, Topic } from '../../types';
import { AudioRecorder } from '../audio/AudioRecorder';
import { ImageCropModal } from './ImageCropModal';

interface Props {
  open: boolean;
  onClose: () => void;
  defaultTopicId?: string;
  defaultTopicName?: string;
  prefillTitle?: string;
  prefillContent?: string;
}

const MAX_CHARS = 500;
const MAX_IMAGES = 4;

export function CreatePostModal({ open, onClose, defaultTopicId, defaultTopicName, prefillTitle, prefillContent }: Props) {
  const user = useAuthStore((s) => s.user);
  const toast = useToastStore();

  // Text
  const [content, setContent] = useState(prefillContent ?? '');
  const [hashtags, setHashtags] = useState('');
  const [showHashtags, setShowHashtags] = useState(false);

  // Images
  const [imagePreviews, setImagePreviews] = useState<{ file: File; preview: string }[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [cropTarget, setCropTarget] = useState<{ index: number; src: string } | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Audio
  const [showAudio, setShowAudio] = useState(false);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioDuration, setAudioDuration] = useState(0);
  const { upload, uploading: uploadingAudio, fileUrl: uploadedAudioUrl, error: audioUploadError, reset: resetAudio } = useAudioUpload();

  // Topic
  const [topicSearch, setTopicSearch] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(
    defaultTopicId && defaultTopicName
      ? { id: defaultTopicId, name: defaultTopicName, slug: '', followersCount: 0, postsCount: 0, createdAt: '' }
      : null,
  );
  const [showTopicSearch, setShowTopicSearch] = useState(false);
  const topicInputRef = useRef<HTMLInputElement>(null);

  const queryClient = useQueryClient();

  const { data: topicResults } = useQuery({
    queryKey: ['topics', 'search', topicSearch],
    queryFn: () => topicsApi.list({ search: topicSearch, limit: 8 }),
    enabled: topicSearch.length >= 1,
    staleTime: 10_000,
  });

  const createMutation = useMutation({
    mutationFn: postsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      toast.showSuccess('Post paylaşıldı!');
      handleClose();
    },
    onError: () => toast.showError('Post paylaşılamadı.'),
  });

  const handleClose = () => {
    setContent('');
    setHashtags('');
    setShowHashtags(false);
    setImagePreviews([]);
    setShowAudio(false);
    setAudioFile(null);
    setAudioDuration(0);
    setSelectedTopic(null);
    setTopicSearch('');
    setShowTopicSearch(false);
    resetAudio();
    onClose();
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, MAX_IMAGES - imagePreviews.length);
    const added = files.map((f) => ({ file: f, preview: URL.createObjectURL(f) }));
    setImagePreviews((p) => [...p, ...added]);
    e.target.value = '';
  };

  const removeImage = (i: number) => {
    setImagePreviews((prev) => {
      URL.revokeObjectURL(prev[i].preview);
      return prev.filter((_, idx) => idx !== i);
    });
  };

  const applyCrop = (index: number, croppedFile: File) => {
    const preview = URL.createObjectURL(croppedFile);
    setImagePreviews((prev) => {
      const updated = [...prev];
      URL.revokeObjectURL(updated[index].preview);
      updated[index] = { file: croppedFile, preview };
      return updated;
    });
    setCropTarget(null);
  };

  const onSubmit = async () => {
    const trimmed = content.trim();
    if (!trimmed && imagePreviews.length === 0 && !audioFile && !uploadedAudioUrl) return;

    // Capture everything before closing (state will be cleared by handleClose)
    const capturedPreviews = [...imagePreviews];
    const capturedAudioFile = audioFile;
    const capturedAudioUrl = uploadedAudioUrl;
    const capturedTopic = selectedTopic;
    const capturedDuration = audioDuration;
    const capturedHashtags = hashtags;

    // Close modal right away — user stays free to do anything
    toast.showPosting('Paylaşılıyor...');
    handleClose();

    // Yield to the event loop so React renders the loading state before the API call
    await new Promise((r) => setTimeout(r, 0));

    try {
      // Upload images in background
      let imageUrls: string[] | undefined;
      if (capturedPreviews.length > 0) {
        const urls: string[] = [];
        for (const { file } of capturedPreviews) {
          try {
            const { uploadUrl, fileUrl } = await mediaApi.getUploadUrl(file.type, 'images');
            const res = await mediaApi.uploadToS3(uploadUrl, file);
            if (res.ok) urls.push(fileUrl);
          } catch { /* skip failed */ }
        }
        imageUrls = urls.length ? urls : undefined;
      }

      // Upload audio
      let finalAudioUrl = capturedAudioUrl;
      if (capturedAudioFile && !capturedAudioUrl) {
        finalAudioUrl = await upload(capturedAudioFile);
      }

      const hasAudio = !!finalAudioUrl;
      const hasText = !!trimmed;
      const type = hasAudio && hasText ? PostType.TEXT_AUDIO : hasAudio ? PostType.AUDIO : PostType.TEXT;

      const inlineTags = (trimmed.match(/#([a-zA-Z0-9_\u00C0-\u017F]+)/g) ?? []).map((t) => t.slice(1).toLowerCase());
      const explicitTags = capturedHashtags ? capturedHashtags.split(',').map((t) => t.trim().replace(/^#/, '').toLowerCase()).filter(Boolean) : [];
      const tags = Array.from(new Set([...inlineTags, ...explicitTags]));

      await createMutation.mutateAsync({
        topicId: capturedTopic?.id,
        content: trimmed || undefined,
        audioUrl: finalAudioUrl ?? undefined,
        audioDuration: capturedDuration || undefined,
        imageUrls,
        type,
        hashtags: tags,
        title: prefillTitle || undefined,
      });
    } catch {
      // error handled by onError in createMutation
    }
  };

  if (!open) return null;

  const isSubmitting = createMutation.isPending || uploadingAudio || uploadingImages;
  const charCount = content.length;
  const isOverLimit = charCount > MAX_CHARS;
  const hasContent = content.trim() || imagePreviews.length > 0 || audioFile || uploadedAudioUrl;
  const canSubmit = !isSubmitting && !isOverLimit && !!hasContent;
  const avatarInitial = user?.username?.[0]?.toUpperCase() ?? '?';

  return (
    <>
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 pt-[4vh] pb-4"
      onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
    >
      <div className="bg-card rounded-2xl w-full max-w-xl mx-4 shadow-2xl flex flex-col max-h-[92vh]">

        {/* ── Top bar ── */}
        <div className="flex items-center justify-between px-4 py-3 shrink-0 border-b">
          <button
            onClick={handleClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-muted transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <button
            onClick={onSubmit}
            disabled={!canSubmit}
            className="px-5 py-1.5 bg-primary text-white rounded-full font-semibold text-sm disabled:opacity-40 flex items-center gap-2 transition-opacity"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Paylaş
          </button>
        </div>

        {/* ── Scrollable body ── */}
        <div className="overflow-y-auto flex-1 px-4 py-3 space-y-3">

          {/* ── Topic selector (always visible, prominent) ── */}
          <div className="relative">
            <p className="text-xs font-medium text-muted-foreground mb-1">
              Konu <span className="text-muted-foreground/60">(isteğe bağlı)</span>
            </p>
            {selectedTopic ? (
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-primary/10 border border-primary/20">
                <span className="flex-1 text-sm font-semibold text-primary">{selectedTopic.name}</span>
                <button
                  type="button"
                  onClick={() => { setSelectedTopic(null); setTopicSearch(''); }}
                  className="text-primary/60 hover:text-primary"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl border bg-muted cursor-text"
                  onClick={() => { setShowTopicSearch(true); setTimeout(() => topicInputRef.current?.focus(), 50); }}
                >
                  <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                  {showTopicSearch ? (
                    <input
                      ref={topicInputRef}
                      value={topicSearch}
                      onChange={(e) => setTopicSearch(e.target.value)}
                      placeholder="Konu ara... (örn: teknoloji)"
                      className="flex-1 bg-transparent text-sm outline-none"
                      autoFocus
                    />
                  ) : (
                    <span className="text-sm text-muted-foreground">Konu seç...</span>
                  )}
                </div>

                {showTopicSearch && topicSearch.length >= 1 && (
                  <div className="absolute z-20 left-0 right-0 top-full mt-1 bg-card border rounded-xl shadow-xl overflow-hidden">
                    {topicResults && topicResults.length > 0 ? (
                      topicResults.map((topic) => (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => { setSelectedTopic(topic); setShowTopicSearch(false); setTopicSearch(''); }}
                          className="w-full px-4 py-2.5 text-left hover:bg-muted flex items-center justify-between"
                        >
                          <span className="font-medium text-sm">{topic.name}</span>
                          <span className="text-xs text-muted-foreground">{topic.followersCount} takipçi</span>
                        </button>
                      ))
                    ) : (
                      <p className="px-4 py-3 text-sm text-muted-foreground">
                        Konu bulunamadı. <a href="/topics" className="text-primary hover:underline">Konu oluştur →</a>
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ── Avatar + textarea ── */}
          <div className="flex gap-3">
            <div className="shrink-0 w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-semibold text-sm overflow-hidden">
              {user?.avatarUrl
                ? <img src={user.avatarUrl} alt="" className="w-full h-full object-cover" />
                : avatarInitial}
            </div>
            <div className="flex-1 min-w-0">
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={prefillContent ? 'Yorumunu ekle...' : 'Ne düşünüyorsun?'}
                rows={5}
                autoFocus
                className="w-full bg-transparent text-base border-none outline-none resize-none placeholder:text-muted-foreground leading-relaxed"
              />
            </div>
          </div>

          {/* ── Image previews ── */}
          {imagePreviews.length > 0 && (
            <div className={`grid gap-1.5 rounded-2xl overflow-hidden ${imagePreviews.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {imagePreviews.map((img, i) => (
                <div key={i} className="relative group">
                  <img src={img.preview} alt="" className="w-full h-auto object-contain rounded-xl" style={{ maxHeight: '320px' }} />
                  <div className="absolute top-2 right-2 flex gap-1">
                    <button
                      type="button"
                      onClick={() => setCropTarget({ index: i, src: img.preview })}
                      className="w-7 h-7 bg-black/70 rounded-full flex items-center justify-center text-white hover:bg-black/90 transition-colors"
                      title="Kırp"
                    >
                      <Scissors className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      className="w-7 h-7 bg-black/70 rounded-full flex items-center justify-center text-white hover:bg-black/90 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── Audio section ── */}
          {showAudio && (
            <div className="rounded-xl bg-muted/50 border p-3">
              <AudioRecorder
                onRecorded={(file, dur) => { setAudioFile(file); setAudioDuration(dur); }}
                onClear={() => { setAudioFile(null); setAudioDuration(0); resetAudio(); }}
                hasRecording={!!audioFile}
              />
              {audioUploadError && <p className="text-red-500 text-xs mt-1">{audioUploadError}</p>}
            </div>
          )}

          {/* ── Hashtags ── */}
          {showHashtags && (
            <input
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              placeholder="#etiket1, #etiket2, #etiket3"
              className="w-full px-3 py-2 rounded-xl border bg-muted text-sm outline-none"
            />
          )}

          {/* Errors */}
          {imageUploadError && <p className="text-amber-500 text-xs">{imageUploadError}</p>}
          {createMutation.isError && (
            <p className="text-red-500 text-xs">
              {(createMutation.error as any)?.response?.data?.message ?? 'Post oluşturulamadı'}
            </p>
          )}
        </div>

        {/* ── Toolbar ── */}
        <div className="border-t px-4 py-2.5 shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-1">
            {/* Image */}
            <>
              <button
                type="button"
                disabled={imagePreviews.length >= MAX_IMAGES}
                onClick={() => imageInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium text-primary hover:bg-primary/10 disabled:opacity-30 transition-colors"
              >
                {uploadingImages ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
                <span>Resim</span>
              </button>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleImagePick}
              />
            </>

            {/* Audio */}
            <button
              type="button"
              onClick={() => setShowAudio((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                showAudio || audioFile
                  ? 'bg-primary/10 text-primary'
                  : 'text-primary hover:bg-primary/10'
              }`}
            >
              <Mic className="w-4 h-4" />
              <span>{audioFile ? 'Ses ✓' : 'Ses'}</span>
            </button>

            {/* Hashtag */}
            <button
              type="button"
              onClick={() => setShowHashtags((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                showHashtags ? 'bg-primary/10 text-primary' : 'text-primary hover:bg-primary/10'
              }`}
            >
              <Hash className="w-4 h-4" />
              <span>Etiket</span>
            </button>
          </div>

          {/* Char counter ring */}
          <div className="flex items-center gap-2">
            <div className="relative w-7 h-7 shrink-0">
              <svg className="w-7 h-7 -rotate-90" viewBox="0 0 28 28">
                <circle cx="14" cy="14" r="10" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-muted" />
                <circle
                  cx="14" cy="14" r="10" fill="none" strokeWidth="2.5"
                  strokeDasharray={`${2 * Math.PI * 10}`}
                  strokeDashoffset={`${2 * Math.PI * 10 * (1 - Math.min(charCount / MAX_CHARS, 1))}`}
                  className={isOverLimit ? 'text-red-500' : charCount > MAX_CHARS * 0.8 ? 'text-amber-500' : 'text-primary'}
                  strokeLinecap="round"
                />
              </svg>
              {charCount > MAX_CHARS * 0.75 && (
                <span className={`absolute inset-0 flex items-center justify-center text-[9px] font-bold ${isOverLimit ? 'text-red-500' : 'text-muted-foreground'}`}>
                  {MAX_CHARS - charCount}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>

    {/* Image crop modal (above main modal) */}
    {cropTarget && (
      <ImageCropModal
        src={cropTarget.src}
        onCrop={(file) => applyCrop(cropTarget.index, file)}
        onClose={() => setCropTarget(null)}
      />
    )}
    </>
  );
}
