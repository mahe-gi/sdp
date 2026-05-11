import React from 'react';
import Navbar from './Navbar';

interface AppLayoutProps {
  children: React.ReactNode;
  /** Max content width — defaults to 680px (narrow, focused) */
  maxWidth?: number | string;
  /** Extra padding class or style override for the content area */
  noPadding?: boolean;
}

export default function AppLayout({
  children,
  maxWidth = 680,
  noPadding = false,
}: AppLayoutProps) {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--color-bg)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Navbar />

      <main
        id="main-content"
        style={{
          flex: 1,
          width: '100%',
          maxWidth: typeof maxWidth === 'number' ? maxWidth : maxWidth,
          margin: '0 auto',
          padding: noPadding ? 0 : 'var(--space-8) var(--space-4) var(--space-12)',
        }}
      >
        {children}
      </main>
    </div>
  );
}
