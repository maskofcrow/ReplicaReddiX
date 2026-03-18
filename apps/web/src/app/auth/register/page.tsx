'use client';

import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authApi } from '../../../lib/api/endpoints';
import { useAuthStore } from '../../../store/slices/auth.store';

interface FormData {
  username: string;
  email: string;
  password: string;
}

export default function RegisterPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>();

  const mutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: async (tokens) => {
      localStorage.setItem('access_token', tokens.accessToken);
      localStorage.setItem('refresh_token', tokens.refreshToken);
      const user = await authApi.me();
      setAuth(user, tokens.accessToken, tokens.refreshToken);
      router.push('/feed');
    },
  });

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-bold mb-1">Create account</h1>
        <p className="text-muted-foreground text-sm mb-6">Join the ReplicaReddiX community</p>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1">Username</label>
            <input
              {...register('username', { required: true, minLength: 3 })}
              className="w-full px-3 py-2 rounded-lg border bg-muted text-sm"
              placeholder="johndoe"
              autoComplete="username"
            />
            {errors.username && (
              <p className="text-red-500 text-xs mt-1">Min 3 characters, letters/numbers/_</p>
            )}
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Email</label>
            <input
              {...register('email', { required: true })}
              type="email"
              className="w-full px-3 py-2 rounded-lg border bg-muted text-sm"
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Password</label>
            <input
              {...register('password', { required: true, minLength: 8 })}
              type="password"
              className="w-full px-3 py-2 rounded-lg border bg-muted text-sm"
              placeholder="••••••••"
              autoComplete="new-password"
            />
            {errors.password && (
              <p className="text-red-500 text-xs mt-1">Min 8 characters</p>
            )}
          </div>

          {mutation.isError && (
            <p className="text-red-500 text-xs">
              {(mutation.error as any)?.response?.data?.message ?? 'Registration failed'}
            </p>
          )}

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full py-2.5 bg-primary text-white rounded-lg font-medium text-sm disabled:opacity-50"
          >
            {mutation.isPending ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="text-center text-sm text-muted-foreground mt-4">
          Already have an account?{' '}
          <Link href="/auth/login" className="text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
