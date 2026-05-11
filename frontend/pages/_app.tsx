import type { AppProps } from 'next/app';
import { Inter } from 'next/font/google';
import '../styles/globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export default function App({ Component, pageProps }: AppProps) {
  return (
    <div className={inter.variable} style={{ fontFamily: 'var(--font-inter, system-ui, sans-serif)' }}>
      <Component {...pageProps} />
    </div>
  );
}
