'use client';

import { useState, useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Mic, FileText, X, Upload, Loader2, Search } from 'lucide-react';
import { postsApi, topicsApi } from '../../lib/api/endpoints';
import { useAudioUpload } from '../../hooks/use-audio-upload';
import { AudioRecorder } from '../audio/AudioRecorder';
import { PostType, Topic } from '../../types';

interface Props {
  open: boolean;
  onClose: () => void;
  defaultTopicId?: string;
  defaultTopicName?: string;
  prefillTitle?: string;
  prefillContent?: string;
}
interface FormData { title: string; content: string; hashtags: string; }

export function CreatePostModal({ open, onClose, defaultTopicId, defaultTopicName, prefillTitle, prefillContent }: Props) {
  const [mode, setMode] = useState<'text' | 'audio' | 'both'>('text');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioDurationSecs, setAudioDurationSecs] = useState<number>(0);
  const [audioSource, setAudioSource] = useState<'upload' | 'record'>('upload');
  const [topicSearch, setTopicSearch] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(
    defaultTopicId && defaultTopicName
      ? { id: defaultTopicId, name: defaultTopicName, slug: '', followersCount: 0, postsCount: 0, createdAt: '' }
      : null,
  );
  const [showTopicDropdown, setShowTopicDropdown] = useState(false);
  const topicRef = useRef<HTMLDivElement>(null);

  const { register, handleSubmit, reset } = useForm<FormData>({
    defaultValues: { title: prefillTitle ?? '', content: prefillContent ?? '', hashtags: '' },
  });
  const { upload, uploading, fileUrl, error: uploadError, reset: resetUpload } = useAudioUpload();
  const queryClient = useQueryClient();

  const { data: topics } = useQuery({
    queryKey: ['topics', 'search', topicSearch],
    queryFn: () => topicsApi.list({ search: topicSearch, limit: 8 }),
    enabled: topicSearch.length >= 1,
    staleTime: 10_000,
  });

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (topicRef.current && !topicRef.current.contains(e.target as Node)) {
        setShowTopicDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const createMutation = useMutation({
    mutationFn: postsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      reset();
      setAudioFile(null);
      setAudioDurationSecs(0);
      setSelectedTopic(null);
      setTopicSearch('');
      resetUpload();
      onClose();
    },
  });

  const onSubmit = async (data: FormData) => {
    if (!selectedTopic) return;

    let finalAudioUrl = fileUrl;
    let finalDuration = audioDurationSecs;

    if (audioFile && !fileUrl) {
      finalAudioUrl = await upload(audioFile);
      if (!finalAudioUrl) return;
    }

    const type =
      mode === 'both' ? PostType.TEXT_AUDIO
      : mode === 'audio' ? PostType.AUDIO
      : PostType.TEXT;

    const tags = data.hashtags
      ? data.hashtags.split(',').map((t) => t.trim().replace('#', '')).filter(Boolean)
      : [];

    await createMutation.mutateAsync({
      topicId: selectedTopic.id,
      title: data.title || undefined,
      content: data.content || undefined,
      audioUrl: finalAudioUrl ?? undefined,
      audioDuration: finalDuration || undefined,
      type,
      hashtags: tags,
    });
  };

  const handleRecorded = (file: File, durationSecs: number) => {
    setAudioFile(file);
    setAudioDurationSecs(durationSecs);
  };

  const handleClearAudio = () => {
    setAudioFile(null);
    setAudioDurationSecs(0);
    resetUpload();
  };

  if (!open) return null;

  const showAudioSection = mode === 'audio' || mode === 'both';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-card rounded-2xl w-full max-w-lg mx-4 shadow-xl max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-card z-10">
          <h2 className="font-semibold text-lg">{prefillTitle ? '💬 Podcas\'ta Tartış' : 'Post Oluştur'}</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode selector */}
        <div className="flex gap-2 p-4 pb-0">
          {(['text', 'audio', 'both'] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                mode === m ? 'bg-primary text-white' : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {m === 'text' && <FileText className="w-3.5 h-3.5" />}
              {m === 'audio' && <Mic className="w-3.5 h-3.5" />}
              {m === 'both' && <><FileText className="w-3.5 h-3.5" /><Mic className="w-3.5 h-3.5" /></>}
              <span>{m === 'text' ? 'Metin' : m === 'audio' ? 'Ses' : 'İkisi'}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="p-4 space-y-3">

          {/* Topic selector */}
          <div ref={topicRef} className="relative">
            <label className="text-xs font-medium text-muted-foreground block mb-1">Konu *</label>

            {selectedTopic ? (
              <div className="flex items-center justify-between px-3 py-2 rounded-lg border bg-primary/10 text-sm">
                <span className="font-medium text-primary">{selectedTopic.name}</span>
                <button type="button" onClick={() => { setSelectedTopic(null); setTopicSearch(''); }}>
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
            ) : (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <input
                  value={topicSearch}
                  onChange={(e) => { setTopicSearch(e.target.value); setShowTopicDropdown(true); }}
                  onFocus={() => setShowTopicDropdown(true)}
                  placeholder="Konu ara..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg border bg-muted text-sm"
                />
              </div>
            )}

            {showTopicDropdown && topics && topics.length > 0 && !selectedTopic && (
              <div className="absolute z-10 w-full mt-1 bg-card border rounded-lg shadow-lg overflow-hidden">
                {topics.map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => { setSelectedTopic(topic); setShowTopicDropdown(false); }}
                    className="w-full px-3 py-2 text-left text-sm hover:bg-muted flex items-center justify-between"
                  >
                    <span className="font-medium">{topic.name}</span>
                    <span className="text-xs text-muted-foreground">{topic.followersCount} takipçi</span>
                  </button>
                ))}
              </div>
            )}

            {showTopicDropdown && topicSearch.length >= 1 && (!topics || topics.length === 0) && (
              <div className="absolute z-10 w-full mt-1 bg-card border rounded-lg shadow-lg p-3">
                <p className="text-sm text-muted-foreground">Konu bulunamadı. Önce <span className="text-primary">/topics</span> sayfasında oluştur.</p>
              </div>
            )}
          </div>

          {/* Title */}
          <input
            {...register('title')}
            placeholder="Başlık (isteğe bağlı)"
            className="w-full px-3 py-2 rounded-lg border bg-muted text-sm"
          />

          {/* Text content */}
          {(mode === 'text' || mode === 'both') && (
            <textarea
              {...register('content')}
              rows={4}
              placeholder="Ne düşünüyorsun?"
              className="w-full px-3 py-2 rounded-lg border bg-muted text-sm resize-none"
            />
          )}

          {/* Audio section */}
          {showAudioSection && (
            <div className="space-y-2">
              {/* Source toggle */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => { setAudioSource('record'); handleClearAudio(); }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    audioSource === 'record' ? 'bg-red-500/10 text-red-500 border border-red-500/30' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" /> Kaydet
                </button>
                <button
                  type="button"
                  onClick={() => { setAudioSource('upload'); handleClearAudio(); }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    audioSource === 'upload' ? 'bg-primary/10 text-primary border border-primary/30' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" /> Yükle
                </button>
              </div>

              {/* Recorder */}
              {audioSource === 'record' && (
                <AudioRecorder
                  onRecorded={handleRecorded}
                  onClear={handleClearAudio}
                  hasRecording={!!audioFile}
                />
              )}

              {/* File upload */}
              {audioSource === 'upload' && (
                <div className="border-2 border-dashed rounded-xl p-4 text-center">
                  {audioFile ? (
                    <div className="flex items-center justify-between">
                      <span className="text-sm truncate">{audioFile.name}</span>
                      <button type="button" onClick={handleClearAudio}><X className="w-4 h-4" /></button>
                    </div>
                  ) : (
                    <label className="cursor-pointer">
                      <Upload className="w-6 h-6 mx-auto mb-2 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">Ses dosyası yükle (3–10 dk)</p>
                      <input
                        type="file"
                        accept="audio/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0] ?? null;
                          setAudioFile(f);
                          setAudioDurationSecs(0);
                        }}
                      />
                    </label>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Hashtags */}
          <input
            {...register('hashtags')}
            placeholder="#etiket1, #etiket2"
            className="w-full px-3 py-2 rounded-lg border bg-muted text-sm"
          />

          {!selectedTopic && (
            <p className="text-amber-500 text-xs">Konu seçmek zorunludur.</p>
          )}
          {uploadError && <p className="text-red-500 text-xs">{uploadError}</p>}
          {createMutation.isError && (
            <p className="text-red-500 text-xs">
              {(createMutation.error as any)?.response?.data?.message ?? 'Post oluşturulamadı'}
            </p>
          )}

          <button
            type="submit"
            disabled={createMutation.isPending || uploading || !selectedTopic}
            className="w-full py-2.5 bg-primary text-white rounded-lg font-medium text-sm disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {(createMutation.isPending || uploading) && <Loader2 className="w-4 h-4 animate-spin" />}
            {uploading ? 'Ses yükleniyor...' : 'Yayınla'}
          </button>
        </form>
      </div>
    </div>
  );
}
