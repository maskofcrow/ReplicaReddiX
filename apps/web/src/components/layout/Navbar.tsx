'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Compass, Bell, LogOut, Radio, MessageSquare } from 'lucide-react';
import { useAuthStore } from '../../store/slices/auth.store';
import { cn } from '../../lib/utils/cn';

const navItems = [
  { href: '/feed', label: 'Feed', icon: Home },
  { href: '/topics', label: 'Topics', icon: Compass },
  { href: '/messages', label: 'Mesajlar', icon: MessageSquare },
  { href: '/notifications', label: 'Bildirimler', icon: Bell },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuthStore();

  if (pathname.startsWith('/auth')) return null;

  const handleLogout = () => {
    logout();
    router.push('/auth/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link href="/feed" className="flex items-center gap-2 font-bold text-lg">
          <Radio className="w-5 h-5 text-primary" />
          <span className="tracking-tight">ReplicaReddiX</span>
        </Link>

        {/* Nav links */}
        <nav className="flex items-center gap-1">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                pathname.startsWith(href)
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted',
              )}
            >
              <Icon className="w-4 h-4" />
              <span className="hidden sm:inline">{label}</span>
            </Link>
          ))}
        </nav>

        {/* User menu */}
        {isAuthenticated && user ? (
          <div className="flex items-center gap-2">
            <Link
              href={`/${user.username}`}
              className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-muted transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold">
                {user.username[0].toUpperCase()}
              </div>
              <span className="text-sm font-medium hidden sm:inline">@{user.username}</span>
            </Link>
            <button
              onClick={handleLogout}
              title="Logout"
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/auth/login" className="text-sm px-3 py-1.5 rounded-lg hover:bg-muted transition-colors">Login</Link>
            <Link href="/auth/register" className="text-sm px-3 py-1.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">Sign up</Link>
          </div>
        )}
      </div>
    </header>
  );
}
