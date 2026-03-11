'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { TrendingUp } from 'lucide-react';
import { topicsApi } from '../../lib/api/endpoints';

export function TrendingTopics() {
  const { data: topics, isLoading } = useQuery({
    queryKey: ['topics', 'trending'],
    queryFn: () => topicsApi.trending(8),
    staleTime: 60_000,
  });

  if (isLoading || !topics?.length) return null;

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center gap-2 mb-3">
        <TrendingUp className="w-4 h-4 text-primary" />
        <h3 className="font-semibold text-sm">Trending Topics</h3>
      </div>
      <ul className="space-y-2">
        {topics.map((topic) => (
          <li key={topic.id}>
            <Link
              href={`/topics/${topic.slug}`}
              className="flex items-center justify-between group"
            >
              <span className="text-sm font-medium group-hover:text-primary transition-colors">
                {topic.name}
              </span>
              <span className="text-xs text-muted-foreground">{topic.followersCount} followers</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
