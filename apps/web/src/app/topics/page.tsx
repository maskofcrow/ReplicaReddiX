'use client';

import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { topicsApi } from '../../lib/api/endpoints';
import { Topic } from '../../types';
import { Search, Plus, Users, FileText, X, Loader2, TrendingUp, Radio } from 'lucide-react';
import Link from 'next/link';
import { SocialPulse } from '../../components/topic/SocialPulse';

const CATEGORIES = ['Gündem', 'Teknoloji', 'Kültür & Sanat', 'Bilim & Fikir', 'Yaşam', 'İş & Kariyer', 'Diğer'];

interface CreateForm { name: string; description: string; category: string; subreddit: string; }

export default function TopicsPage() {
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const queryClient = useQueryClient();

  const { data: topics, isLoading } = useQuery({
    queryKey: ['topics', 'list', search],
    queryFn: () => topicsApi.list({ search: search || undefined, limit: 30 }),
    staleTime: 15_000,
  });

  const { data: trending } = useQuery({
    queryKey: ['topics', 'trending'],
    queryFn: () => topicsApi.trending(8),
    staleTime: 60_000,
  });

  // Auto-select first trending topic on load
  useEffect(() => {
    if (!selectedTopic && trending && trending.length > 0) {
      setSelectedTopic(trending[0]);
    }
  }, [trending, selectedTopic]);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateForm>();

  const createMutation = useMutation({
    mutationFn: topicsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['topics'] });
      reset();
      setShowCreate(false);
    },
  });

  const followMutation = useMutation({
    mutationFn: (id: string) => topicsApi.follow(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['topics'] }),
  });

  const onSubmit = (data: CreateForm) => {
    createMutation.mutate({
      name: data.name,
      description: data.description || undefined,
      category: data.category || undefined,
      subreddit: data.subreddit || undefined,
    });
  };

  const displayTopics = topics ?? [];

  // Group by category
  const grouped = displayTopics.reduce<Record<string, Topic[]>>((acc, t) => {
    const cat = t.category ?? 'Diğer';
    (acc[cat] ??= []).push(t);
    return acc;
  }, {});
  const categoryOrder = ['Gündem', 'Teknoloji', 'Kültür & Sanat', 'Bilim & Fikir', 'Yaşam', 'İş & Kariyer', 'Diğer'];
  const sortedCategories = Object.keys(grouped).sort(
    (a, b) => (categoryOrder.indexOf(a) + 1 || 99) - (categoryOrder.indexOf(b) + 1 || 99),
  );

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Topics</h1>
          <p className="text-muted-foreground text-sm mt-1">Topicları keşfet, takip et, tartışmayı başlat</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Yeni Topic
        </button>
      </div>

      {/* Create Topic Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-2xl w-full max-w-md mx-4 shadow-xl">
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="font-semibold text-lg">Topic Oluştur</h2>
              <button onClick={() => { setShowCreate(false); reset(); }} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="p-4 space-y-3">
              <div>
                <input
                  {...register('name', { required: 'Topic adı zorunlu', minLength: { value: 2, message: 'En az 2 karakter' } })}
                  placeholder="Topic adı *"
                  className="w-full px-3 py-2 rounded-lg border bg-muted text-sm"
                />
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
              </div>
              <select
                {...register('category')}
                className="w-full px-3 py-2 rounded-lg border bg-muted text-sm"
              >
                <option value="">Kategori seç (isteğe bağlı)</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <input
                {...register('subreddit')}
                placeholder="Reddit subreddit (isteğe bağlı, örn: programming)"
                className="w-full px-3 py-2 rounded-lg border bg-muted text-sm"
              />
              <textarea
                {...register('description')}
                rows={3}
                placeholder="Açıklama (isteğe bağlı)"
                className="w-full px-3 py-2 rounded-lg border bg-muted text-sm resize-none"
              />
              {createMutation.isError && (
                <p className="text-red-500 text-xs">
                  {(createMutation.error as any)?.response?.data?.message ?? 'Topic oluşturulamadı'}
                </p>
              )}
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="w-full py-2.5 bg-primary text-white rounded-lg font-medium text-sm disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {createMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                Oluştur
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">

        {/* Left: topics */}
        <div className="min-w-0">

          {/* Trending strip */}
          {trending && trending.length > 0 && !search && (
            <div className="mb-5">
              <div className="flex items-center gap-2 mb-2.5">
                <TrendingUp className="w-4 h-4 text-primary" />
                <span className="font-semibold text-xs text-muted-foreground uppercase tracking-wide">Trend</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {trending.map((topic) => (
                  <button
                    key={topic.id}
                    onClick={() => setSelectedTopic(topic)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm font-medium transition-colors ${
                      selectedTopic?.id === topic.id
                        ? 'bg-primary text-white border-primary'
                        : 'bg-card hover:bg-primary hover:text-white hover:border-primary'
                    }`}
                  >
                    {topic.name}
                    <span className={`text-xs ${selectedTopic?.id === topic.id ? 'opacity-70' : 'opacity-50'}`}>
                      {topic.followersCount}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Topic ara..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border bg-muted text-sm"
            />
          </div>

          {/* Topic list */}
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="rounded-xl border p-4 animate-pulse flex items-center gap-3">
                  <div className="h-4 bg-muted rounded flex-1" />
                  <div className="h-3 bg-muted rounded w-16" />
                </div>
              ))}
            </div>
          ) : displayTopics.length > 0 ? (
            <div className="space-y-5">
              {(search ? [['Sonuçlar', displayTopics]] : sortedCategories.map((cat) => [cat, grouped[cat]])).map(([cat, items]) => (
                <div key={cat as string}>
                  {!search && (
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                      {cat as string}
                    </p>
                  )}
                  <div className="space-y-1.5">
                    {(items as Topic[]).map((topic) => (
                      <TopicRow
                        key={topic.id}
                        topic={topic}
                        selected={selectedTopic?.id === topic.id}
                        onSelect={() => setSelectedTopic(topic)}
                        onFollow={() => followMutation.mutate(topic.id)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <p className="text-muted-foreground text-sm">
                {search ? `"${search}" için topic bulunamadı` : 'Henüz topic yok. İlk sen oluştur!'}
              </p>
              {!search && (
                <button
                  onClick={() => setShowCreate(true)}
                  className="mt-4 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium"
                >
                  İlk topic'i oluştur
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Reddit Pulse for selected topic */}
        <aside className="space-y-4">
          {selectedTopic ? (
            <>
              <div className="flex items-center gap-2 px-1">
                <Radio className="w-4 h-4 text-primary animate-pulse" />
                <span className="text-sm font-semibold">{selectedTopic.name} hakkında Reddit</span>
              </div>
              <SocialPulse topicName={selectedTopic.name} topicId={selectedTopic.id} subreddit={selectedTopic.subreddit} />
              <Link
                href={`/topics/${selectedTopic.slug}`}
                className="block text-center text-sm text-primary hover:underline py-1"
              >
                {selectedTopic.name} topicine git →
              </Link>
            </>
          ) : (
            <div className="rounded-xl border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
              Bir topic seç — Reddit&apos;te neler konuşuluyor görelim
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function TopicRow({ topic, selected, onSelect, onFollow }: {
  topic: Topic;
  selected: boolean;
  onSelect: () => void;
  onFollow: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className={`rounded-xl border p-3.5 flex items-center gap-3 cursor-pointer transition-all ${
        selected
          ? 'border-primary/40 bg-primary/5 shadow-sm'
          : 'bg-card hover:border-primary/20 hover:bg-muted/30'
      }`}
    >
      {/* Active indicator */}
      <div className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${selected ? 'bg-primary' : 'bg-muted-foreground/30'}`} />

      <div className="flex-1 min-w-0">
        <Link
          href={`/topics/${topic.slug}`}
          onClick={(e) => e.stopPropagation()}
          className="font-medium text-sm hover:text-primary transition-colors"
        >
          {topic.name}
        </Link>
        {topic.description && (
          <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{topic.description}</p>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Users className="w-3 h-3" />{topic.followersCount}</span>
          <span className="flex items-center gap-1 hidden sm:flex"><FileText className="w-3 h-3" />{topic.postsCount}</span>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onFollow(); }}
          className="text-xs px-2.5 py-1 rounded-full border border-primary text-primary hover:bg-primary hover:text-white transition-colors font-medium shrink-0"
        >
          Takip
        </button>
      </div>
    </div>
  );
}
