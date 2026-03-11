'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Hash } from 'lucide-react';
import { hashtagsApi } from '../../lib/api/endpoints';

export function TrendingHashtags() {
  const { data: tags } = useQuery({
    queryKey: ['hashtags', 'trending'],
    queryFn: () => hashtagsApi.trending(10),
    staleTime: 120_000,
  });

  if (!tags?.length) return null;

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center gap-2 mb-3">
        <Hash className="w-4 h-4 text-primary" />
        <h3 className="font-semibold text-sm">Trending Tags</h3>
      </div>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag: any) => (
          <Link
            key={tag.id}
            href={`/hashtag/${tag.name}`}
            className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
          >
            #{tag.name}
          </Link>
        ))}
      </div>
    </div>
  );
}
