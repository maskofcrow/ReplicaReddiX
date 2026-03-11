'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { CreatePostModal } from './CreatePostModal';
import { useAuthStore } from '../../store/slices/auth.store';

interface Props {
  defaultTopicId?: string;
  defaultTopicName?: string;
}

export function CreatePostButton({ defaultTopicId, defaultTopicName }: Props) {
  const [open, setOpen] = useState(false);
  const { isAuthenticated } = useAuthStore();

  if (!isAuthenticated) return null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="w-full flex items-center gap-3 p-4 rounded-xl border bg-card text-muted-foreground hover:bg-muted/50 transition-colors text-sm"
      >
        <Plus className="w-4 h-4" />
        <span>Share your thoughts or a mini podcast...</span>
      </button>
      <CreatePostModal
        open={open}
        onClose={() => setOpen(false)}
        defaultTopicId={defaultTopicId}
        defaultTopicName={defaultTopicName}
      />
    </>
  );
}
