import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, FlatList,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { usersApi, postsApi } from '../../api/endpoints';
import { PostCard } from '../../components/feed/PostCard';
import type { Post } from '../../types';

interface ProfileScreenProps {
  currentUserId?: string;
}

export function ProfileScreen({ currentUserId }: ProfileScreenProps) {
  const { username } = useLocalSearchParams<{ username: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const cleanUsername = (username ?? '').replace(/^@/, '');
  const isAuthenticated = !!currentUserId;

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['profile', cleanUsername],
    queryFn: () => usersApi.getProfile(cleanUsername),
    enabled: !!cleanUsername,
  });

  const { data: followStatus } = useQuery({
    queryKey: ['follow-status', cleanUsername],
    queryFn: () => usersApi.followStatus(cleanUsername),
    enabled: isAuthenticated && !!profile && profile.id !== currentUserId,
    staleTime: 30_000,
  });

  const { data: posts, isLoading: postsLoading } = useQuery({
    queryKey: ['user-posts', profile?.id],
    queryFn: () => postsApi.getByUser(profile!.id, { limit: 20 }),
    enabled: !!profile?.id,
  });

  const followMutation = useMutation({
    mutationFn: () =>
      followStatus?.isFollowing ? usersApi.unfollow(profile!.id) : usersApi.follow(profile!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['follow-status', cleanUsername] });
      queryClient.invalidateQueries({ queryKey: ['profile', cleanUsername] });
    },
  });

  if (profileLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#7c3aed" />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFound}>Kullanıcı bulunamadı</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backLink}>← Geri dön</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isOwnProfile = currentUserId === profile.id;

  return (
    <FlatList
      data={posts ?? []}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      renderItem={({ item }: { item: Post }) => (
        <PostCard post={item} currentUserId={currentUserId} />
      )}
      ListHeaderComponent={
        <View>
          {/* Back */}
          <TouchableOpacity style={styles.back} onPress={() => router.back()}>
            <Text style={styles.backText}>← Geri</Text>
          </TouchableOpacity>

          {/* Profile card */}
          <View style={styles.profileCard}>
            <View style={styles.topRow}>
              {/* Avatar */}
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {profile.username[0].toUpperCase()}
                </Text>
              </View>

              {/* Follow / Edit button */}
              {isAuthenticated && !isOwnProfile && (
                <TouchableOpacity
                  style={[
                    styles.actionBtn,
                    followStatus?.isFollowing && styles.unfollowBtn,
                  ]}
                  onPress={() => followMutation.mutate()}
                  disabled={followMutation.isPending}
                >
                  <Text style={[
                    styles.actionBtnText,
                    followStatus?.isFollowing && styles.unfollowBtnText,
                  ]}>
                    {followStatus?.isFollowing ? 'Takibi Bırak' : 'Takip Et'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Name */}
            <View style={styles.nameRow}>
              <Text style={styles.username}>@{profile.username}</Text>
              {profile.isVerified && <Text style={styles.verified}>✓</Text>}
            </View>

            {profile.bio && <Text style={styles.bio}>{profile.bio}</Text>}

            {/* Stats */}
            <View style={styles.stats}>
              <View style={styles.stat}>
                <Text style={styles.statNum}>{posts?.length ?? 0}</Text>
                <Text style={styles.statLabel}>Post</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statNum}>{profile.followersCount}</Text>
                <Text style={styles.statLabel}>Takipçi</Text>
              </View>
              <View style={styles.stat}>
                <Text style={styles.statNum}>{profile.followingCount}</Text>
                <Text style={styles.statLabel}>Takip</Text>
              </View>
              <Text style={styles.joinDate}>
                {formatDistanceToNow(new Date(profile.createdAt), { addSuffix: true })} katıldı
              </Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>POSTLAR</Text>

          {postsLoading && <ActivityIndicator style={{ marginTop: 20 }} color="#7c3aed" />}
          {!postsLoading && (!posts || posts.length === 0) && (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>Henüz post yok.</Text>
            </View>
          )}
        </View>
      }
      ListEmptyComponent={null}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  notFound: { fontSize: 16, color: '#6b7280', marginBottom: 12 },
  backLink: { color: '#7c3aed', fontSize: 14 },
  back: { marginBottom: 12 },
  backText: { color: '#6b7280', fontSize: 14 },
  profileCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    gap: 10,
  },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#ede9fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#7c3aed', fontWeight: '700', fontSize: 26 },
  actionBtn: {
    backgroundColor: '#7c3aed',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  unfollowBtn: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#d1d5db' },
  actionBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  unfollowBtnText: { color: '#374151' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  username: { fontSize: 20, fontWeight: '700' },
  verified: { color: '#7c3aed', fontSize: 16, fontWeight: '700' },
  bio: { fontSize: 14, color: '#374151', lineHeight: 20 },
  stats: { flexDirection: 'row', alignItems: 'center', gap: 20, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#f3f4f6' },
  stat: { alignItems: 'center' },
  statNum: { fontSize: 18, fontWeight: '700' },
  statLabel: { fontSize: 11, color: '#6b7280' },
  joinDate: { marginLeft: 'auto', fontSize: 11, color: '#9ca3af' },
  sectionTitle: { fontSize: 11, fontWeight: '700', color: '#9ca3af', letterSpacing: 1, marginBottom: 8, marginTop: 4 },
  empty: { alignItems: 'center', padding: 32 },
  emptyText: { fontSize: 14, color: '#9ca3af' },
});
