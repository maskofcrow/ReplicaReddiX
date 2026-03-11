'use client';

import { useInfiniteQuery } from '@tanstack/react-query';
import { feedApi } from '../lib/api/endpoints';

const PAGE_SIZE = 20;

export function useHomeFeed() {
  return useInfiniteQuery({
    queryKey: ['feed', 'home'],
    queryFn: ({ pageParam = 0 }) =>
      feedApi.home({ limit: PAGE_SIZE, offset: pageParam as number }),
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined,
    initialPageParam: 0,
    staleTime: 30_000,
  });
}

export function useTopicFeed(slug: string) {
  return useInfiniteQuery({
    queryKey: ['feed', 'topic', slug],
    queryFn: ({ pageParam = 0 }) =>
      feedApi.byTopic(slug, { limit: PAGE_SIZE, offset: pageParam as number }),
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined,
    initialPageParam: 0,
    enabled: !!slug,
    staleTime: 30_000,
  });
}

export function useTrendingFeed() {
  return useInfiniteQuery({
    queryKey: ['feed', 'trending'],
    queryFn: ({ pageParam = 0 }) =>
      feedApi.trending({ limit: PAGE_SIZE, offset: pageParam as number }),
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined,
    initialPageParam: 0,
    staleTime: 60_000,
  });
}

export function useTagFeed(tag: string) {
  return useInfiniteQuery({
    queryKey: ['feed', 'tag', tag],
    queryFn: ({ pageParam = 0 }) =>
      feedApi.byTag(tag, { limit: PAGE_SIZE, offset: pageParam as number }),
    getNextPageParam: (lastPage, pages) =>
      lastPage.length === PAGE_SIZE ? pages.length * PAGE_SIZE : undefined,
    initialPageParam: 0,
    enabled: !!tag,
    staleTime: 30_000,
  });
}
