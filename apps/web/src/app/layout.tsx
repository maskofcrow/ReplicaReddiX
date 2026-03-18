import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { Providers } from './providers';
import { Navbar } from '../components/layout/Navbar';

const ADSENSE_ID = process.env.NEXT_PUBLIC_ADSENSE_ID ?? '';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'ReplicaReddiX — Reddit Meets Short-form Audio',
  description: 'Topic-based social platform combining Reddit-style community discussions with short audio clips. Follow topics, share voice takes, and engage with trending content.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        {ADSENSE_ID && (
          <Script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_ID}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        )}
        <Providers>
          <Navbar />
          <main>{children}</main>
        </Providers>
      </body>
    </html>
  );
}
