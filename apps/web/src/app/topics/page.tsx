'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { topicsApi } from '../../lib/api/endpoints';
import { Topic } from '../../types';
import { Search, Plus, Users, FileText, X, Loader2, TrendingUp } from 'lucide-react';
import Link from 'next/link';

interface CreateForm { name: string; description: string; }

export default function TopicsPage() {
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const queryClient = useQueryClient();

  const { data: topics, isLoading } = useQuery({
    queryKey: ['topics', 'list', search],
    queryFn: () => topicsApi.list({ search: search || undefined, limit: 30 }),
    staleTime: 15_000,
  });

  const { data: trending } = useQuery({
    queryKey: ['topics', 'trending'],
    queryFn: () => topicsApi.trending(6),
    staleTime: 60_000,
  });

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
    createMutation.mutate({ name: data.name, description: data.description || undefined });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Topics</h1>
          <p className="text-muted-foreground text-sm mt-1">Discover and follow topics that interest you</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Topic
        </button>
      </div>

      {/* Create Topic Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card rounded-2xl w-full max-w-md mx-4 shadow-xl">
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="font-semibold text-lg">Create Topic</h2>
              <button onClick={() => { setShowCreate(false); reset(); }} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="p-4 space-y-3">
              <div>
                <input
                  {...register('name', { required: 'Topic name is required', minLength: { value: 2, message: 'At least 2 characters' } })}
                  placeholder="Topic name *"
                  className="w-full px-3 py-2 rounded-lg border bg-muted text-sm"
                />
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
              </div>
              <textarea
                {...register('description')}
                rows={3}
                placeholder="Description (optional)"
                className="w-full px-3 py-2 rounded-lg border bg-muted text-sm resize-none"
              />
              {createMutation.isError && (
                <p className="text-red-500 text-xs">
                  {(createMutation.error as any)?.response?.data?.message ?? 'Failed to create topic'}
                </p>
              )}
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="w-full py-2.5 bg-primary text-white rounded-lg font-medium text-sm disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {createMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                Create Topic
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Trending strip */}
      {trending && trending.length > 0 && !search && (
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-primary" />
            <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Trending</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {trending.map((topic) => (
              <Link
                key={topic.id}
                href={`/topics/${topic.slug}`}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border bg-card text-sm font-medium hover:bg-primary hover:text-white hover:border-primary transition-colors"
              >
                {topic.name}
                <span className="text-xs opacity-60">{topic.followersCount}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search topics..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border bg-muted text-sm"
        />
      </div>

      {/* Topic grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-xl border p-4 animate-pulse space-y-2">
              <div className="h-4 bg-muted rounded w-2/3" />
              <div className="h-3 bg-muted rounded w-full" />
              <div className="h-3 bg-muted rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : topics && topics.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {topics.map((topic) => (
            <TopicCard key={topic.id} topic={topic} onFollow={() => followMutation.mutate(topic.id)} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <p className="text-muted-foreground text-sm">
            {search ? `No topics found for "${search}"` : 'No topics yet. Be the first to create one!'}
          </p>
          {!search && (
            <button
              onClick={() => setShowCreate(true)}
              className="mt-4 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium"
            >
              Create the first topic
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function TopicCard({ topic, onFollow }: { topic: Topic; onFollow: () => void }) {
  return (
    <div className="rounded-xl border bg-card p-4 flex flex-col gap-3 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <Link href={`/topics/${topic.slug}`} className="font-semibold text-sm hover:text-primary transition-colors line-clamp-1">
          {topic.name}
        </Link>
        <button
          onClick={onFollow}
          className="shrink-0 text-xs px-2.5 py-1 rounded-full border border-primary text-primary hover:bg-primary hover:text-white transition-colors font-medium"
        >
          Follow
        </button>
      </div>
      {topic.description && (
        <p className="text-xs text-muted-foreground line-clamp-2">{topic.description}</p>
      )}
      <div className="flex items-center gap-3 text-xs text-muted-foreground mt-auto">
        <span className="flex items-center gap-1"><Users className="w-3 h-3" />{topic.followersCount} followers</span>
        <span className="flex items-center gap-1"><FileText className="w-3 h-3" />{topic.postsCount} posts</span>
      </div>
    </div>
  );
}
