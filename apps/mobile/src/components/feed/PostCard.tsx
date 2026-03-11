import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { formatDistanceToNow } from 'date-fns';
import { useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Post } from '../../types';
import { AudioPlayerMobile } from '../audio/AudioPlayerMobile';
import { likesApi, postsApi } from '../../api/endpoints';

interface PostCardProps {
  post: Post;
  currentUserId?: string;
}

export function PostCard({ post, currentUserId }: PostCardProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isAuthenticated = !!currentUserId;

  const displayPost = post.repostOf ?? post;

  const { data: likeStatus } = useQuery({
    queryKey: ['like-status', displayPost.id],
    queryFn: () => likesApi.status(displayPost.id),
    enabled: isAuthenticated,
    staleTime: 30_000,
  });

  const { data: repostStatus } = useQuery({
    queryKey: ['repost-status', displayPost.id],
    queryFn: () => postsApi.repostStatus(displayPost.id),
    enabled: isAuthenticated && !post.repostOfId,
    staleTime: 30_000,
  });

  const likeMutation = useMutation({
    mutationFn: () => likeStatus?.liked ? likesApi.unlike(displayPost.id) : likesApi.like(displayPost.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['like-status', displayPost.id] });
    },
  });

  const repostMutation = useMutation({
    mutationFn: () => repostStatus?.reposted ? postsApi.undoRepost(displayPost.id) : postsApi.repost(displayPost.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feed'] });
      queryClient.invalidateQueries({ queryKey: ['repost-status', displayPost.id] });
    },
  });

  return (
    <View style={styles.card}>
      {/* Repost banner */}
      {post.repostOfId && post.user && (
        <View style={styles.repostBanner}>
          <Text style={styles.repostText}>
            🔁 @{post.user.username} repost etti
          </Text>
        </View>
      )}

      {/* Header */}
      <TouchableOpacity
        style={styles.header}
        onPress={() => router.push(`/profile/${displayPost.user?.username}`)}
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {displayPost.user?.username?.[0]?.toUpperCase() ?? '?'}
          </Text>
        </View>
        <View style={styles.meta}>
          <Text style={styles.username}>@{displayPost.user?.username}</Text>
          <Text style={styles.topic}>
            {displayPost.topic?.name} · {formatDistanceToNow(new Date(displayPost.createdAt), { addSuffix: true })}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Content */}
      {displayPost.title && <Text style={styles.title}>{displayPost.title}</Text>}
      {displayPost.content && (
        <Text style={styles.content} numberOfLines={4}>{displayPost.content}</Text>
      )}

      {/* Audio */}
      {displayPost.audioUrl && (
        <AudioPlayerMobile src={displayPost.audioUrl} duration={displayPost.audioDuration} />
      )}

      {/* Hashtags */}
      {displayPost.hashtags && displayPost.hashtags.length > 0 && (
        <View style={styles.tags}>
          {displayPost.hashtags.map((tag) => (
            <TouchableOpacity
              key={tag.id}
              onPress={() => router.push(`/hashtag/${tag.name}`)}
            >
              <Text style={styles.tag}>#{tag.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Actions */}
      <View style={styles.actions}>
        {/* Like */}
        <TouchableOpacity
          style={styles.action}
          onPress={() => isAuthenticated && likeMutation.mutate()}
        >
          <Text style={[styles.actionText, likeStatus?.liked && styles.liked]}>
            {likeStatus?.liked ? '♥' : '♡'} {displayPost.likesCount}
          </Text>
        </TouchableOpacity>

        {/* Comment */}
        <TouchableOpacity
          style={styles.action}
          onPress={() => router.push(`/post/${displayPost.id}`)}
        >
          <Text style={styles.actionText}>💬 {displayPost.commentsCount}</Text>
        </TouchableOpacity>

        {/* Repost */}
        {!post.repostOfId && (
          <TouchableOpacity
            style={styles.action}
            onPress={() => isAuthenticated && repostMutation.mutate()}
          >
            <Text style={[styles.actionText, repostStatus?.reposted && styles.reposted]}>
              🔁 {displayPost.repostsCount ?? 0}
            </Text>
          </TouchableOpacity>
        )}

        {/* Views */}
        <Text style={[styles.actionText, styles.views]}>
          👁 {displayPost.viewsCount ?? 0}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    gap: 8,
  },
  repostBanner: {
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  repostText: { fontSize: 11, color: '#6b7280' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ede9fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#7c3aed', fontWeight: '700', fontSize: 14 },
  meta: { flex: 1 },
  username: { fontSize: 13, fontWeight: '600' },
  topic: { fontSize: 11, color: '#6b7280' },
  title: { fontSize: 15, fontWeight: '600' },
  content: { fontSize: 14, lineHeight: 20, color: '#374151' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { fontSize: 12, color: '#7c3aed' },
  actions: { flexDirection: 'row', gap: 16, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f3f4f6', alignItems: 'center' },
  action: { flexDirection: 'row', alignItems: 'center' },
  actionText: { fontSize: 13, color: '#6b7280' },
  liked: { color: '#ef4444' },
  reposted: { color: '#22c55e' },
  views: { marginLeft: 'auto', fontSize: 11 },
});
