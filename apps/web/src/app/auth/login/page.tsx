'use client';

import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authApi } from '../../../lib/api/endpoints';
import { useAuthStore } from '../../../store/slices/auth.store';

interface FormData {
  emailOrUsername: string;
  password: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>();

  const mutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: async (tokens) => {
      // Token'ı önce localStorage'a yaz, sonra me() çağır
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
        <h1 className="text-2xl font-bold mb-1">Welcome back</h1>
        <p className="text-muted-foreground text-sm mb-6">Sign in to your ReplicaReddiX account</p>

        <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="space-y-4">
          <div>
            <label className="text-sm font-medium block mb-1">Email or Username</label>
            <input
              {...register('emailOrUsername', { required: true })}
              className="w-full px-3 py-2 rounded-lg border bg-muted text-sm"
              placeholder="you@example.com"
              autoComplete="username"
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Password</label>
            <input
              {...register('password', { required: true })}
              type="password"
              className="w-full px-3 py-2 rounded-lg border bg-muted text-sm"
              placeholder="••••••••"
              autoComplete="current-password"
            />
          </div>

          {mutation.isError && (
            <p className="text-red-500 text-xs">Invalid credentials. Please try again.</p>
          )}

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full py-2.5 bg-primary text-white rounded-lg font-medium text-sm disabled:opacity-50"
          >
            {mutation.isPending ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="text-center text-sm text-muted-foreground mt-4">
          Don&apos;t have an account?{' '}
          <Link href="/auth/register" className="text-primary hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
