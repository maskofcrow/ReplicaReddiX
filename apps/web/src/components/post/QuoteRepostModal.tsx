'use client';

import { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Repeat2, ImageIcon, Loader2 } from 'lucide-react';
import { postsApi, topicsApi, mediaApi } from '../../lib/api/endpoints';
import { useToastStore } from '../../store/slices/toast.store';
import type { Post, Topic } from '../../types';
import { cn } from '../../lib/utils/cn';

interface QuoteRepostModalProps {
  post: Post;
  onClose: () => void;
}

const MAX_IMAGES = 4;

export function QuoteRepostModal({ post, onClose }: QuoteRepostModalProps) {
  const queryClient = useQueryClient();
  const toast = useToastStore();
  const [content, setContent] = useState('');
  const [topicSearch, setTopicSearch] = useState('');
  const [topicResults, setTopicResults] = useState<Topic[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [topicDropdownOpen, setTopicDropdownOpen] = useState(false);

  const [imagePreviews, setImagePreviews] = useState<{ file: File; preview: string }[]>([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const isReddit = !!post.redditPostId;
  const original = post;

  const searchTopics = async (q: string) => {
    setTopicSearch(q);
    if (!q.trim()) { setTopicResults([]); setTopicDropdownOpen(false); return; }
    try {
      const results = await topicsApi.list({ search: q, limit: 5 });
      setTopicResults(results);
      setTopicDropdownOpen(true);
    } catch { setTopicResults([]); }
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

  const quoteRepostMutation = useMutation({
    mutationFn: async (captured: {
      previews: { file: File }[];
      contentText: string;
      topicId?: string;
    }) => {
      let imageUrls: string[] | undefined;
      if (captured.previews.length > 0) {
        const urls: string[] = [];
        for (const { file } of captured.previews) {
          try {
            const { uploadUrl, fileUrl } = await mediaApi.getUploadUrl(file.type, 'images');
            const res = await mediaApi.uploadToS3(uploadUrl, file);
            if (res.ok) urls.push(fileUrl);
          } catch { /* skip failed */ }
        }
        imageUrls = urls.length ? urls : undefined;
      }
      return postsApi.quoteRepost(post.id, {
        content: captured.contentText,
        topicId: captured.topicId,
        imageUrls,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['repost-status', post.id] });
      toast.showSuccess('Repost paylaşıldı!');
    },
    onError: () => toast.showError('Repost paylaşılamadı.'),
  });

  const handleSubmit = () => {
    if (!content.trim()) return;
    const captured = {
      previews: [...imagePreviews],
      contentText: content.trim(),
      topicId: selectedTopic?.id,
    };
    toast.showPosting('Paylaşılıyor...');
    onClose(); // close immediately
    setTimeout(() => quoteRepostMutation.mutate(captured), 0);
  };

  const canSubmit = content.trim().length > 0 && !quoteRepostMutation.isPending && !uploadingImages;
  const isLoading = quoteRepostMutation.isPending || uploadingImages;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-card border rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b shrink-0">
          <h2 className="font-semibold text-sm flex items-center gap-2">
            <Repeat2 className="w-4 h-4 text-green-500" />
            {isReddit ? 'Reddit\'i Paylaş' : 'Alıntı Repost'}
          </h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-muted transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {/* User's quote text */}
          <textarea
            autoFocus
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Düşünceni ekle..."
            rows={3}
            className="w-full resize-none bg-muted/50 rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 ring-primary/30"
          />

          {/* Image upload */}
          <div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={imagePreviews.length >= MAX_IMAGES}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors disabled:opacity-40"
              >
                <ImageIcon className="w-4 h-4" />
                Görsel ekle {imagePreviews.length > 0 && `(${imagePreviews.length}/${MAX_IMAGES})`}
              </button>
            </div>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleImagePick}
            />
            {imagePreviews.length > 0 && (
              <div className={cn('grid gap-1 mt-2 rounded-xl overflow-hidden', imagePreviews.length === 1 ? 'grid-cols-1' : 'grid-cols-2')}>
                {imagePreviews.map((img, i) => (
                  <div key={i} className="relative group">
                    <img src={img.preview} alt="" className="w-full h-28 object-cover" />
                    <button
                      onClick={() => removeImage(i)}
                      className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {imageError && <p className="text-xs text-red-500 mt-1">{imageError}</p>}
          </div>

          {/* Topic selector (optional) */}
          <div className="relative">
            <input
              type="text"
              value={selectedTopic ? selectedTopic.name : topicSearch}
              onChange={(e) => { setSelectedTopic(null); searchTopics(e.target.value); }}
              placeholder="Konu seç (isteğe bağlı)"
              className="w-full bg-muted/50 rounded-xl px-3 py-2 text-sm outline-none focus:ring-2 ring-primary/30"
            />
            {selectedTopic && (
              <button
                onClick={() => { setSelectedTopic(null); setTopicSearch(''); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-muted"
              >
                <X className="w-3 h-3" />
              </button>
            )}
            {topicDropdownOpen && topicResults.length > 0 && (
              <div className="absolute top-full mt-1 left-0 right-0 z-10 bg-card border rounded-xl shadow-lg overflow-hidden">
                {topicResults.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => { setSelectedTopic(t); setTopicDropdownOpen(false); setTopicSearch(''); }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-muted transition-colors"
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Original post embed */}
          <div className={cn(
            'rounded-xl overflow-hidden border',
            isReddit
              ? 'border-orange-500/30 bg-orange-500/5'
              : 'border-border bg-muted/20',
          )}>
            {/* Accent bar */}
            <div className={cn('h-0.5 w-full', isReddit ? 'bg-gradient-to-r from-orange-500 to-orange-400' : 'bg-gradient-to-r from-primary/60 to-primary/20')} />
            <div className="px-3 py-2.5 space-y-1">
              <div className="flex items-center gap-1.5">
                {isReddit && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-orange-500/15 text-orange-500 uppercase tracking-wide">Reddit</span>
                )}
                {original.user && (
                  <span className="text-xs font-semibold text-muted-foreground">@{original.user.username}</span>
                )}
              </div>
              {original.title && <p className="font-semibold text-sm line-clamp-1">{original.title}</p>}
              {original.content && (
                <p className="text-sm text-foreground/70 line-clamp-2 whitespace-pre-line">{original.content}</p>
              )}
              {original.imageUrls && original.imageUrls.length > 0 && (
                <div className={cn('grid gap-1 mt-1.5 rounded-lg overflow-hidden', original.imageUrls.length === 1 ? 'grid-cols-1' : 'grid-cols-2')}>
                  {original.imageUrls.slice(0, 4).map((url, i) => (
                    <img key={i} src={url} alt="" className="w-full h-20 object-cover" />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t shrink-0 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border text-sm hover:bg-muted transition-colors"
          >
            İptal
          </button>
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50 hover:opacity-90 transition-opacity"
          >
            {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {isLoading ? 'Paylaşılıyor...' : 'Paylaş'}
          </button>
        </div>
      </div>
    </div>
  );
}
