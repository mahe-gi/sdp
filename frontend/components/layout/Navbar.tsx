import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import {
  Activity,
  ChevronDown,
  Clock,
  LogOut,
  Menu,
  Stethoscope,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: '/diagnose',
    label: 'Diagnose',
    icon: <Stethoscope size={16} strokeWidth={1.8} aria-hidden="true" />,
  },
  {
    href: '/history',
    label: 'History',
    icon: <Clock size={16} strokeWidth={1.8} aria-hidden="true" />,
  },
];

export default function Navbar() {
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Shadow on scroll
  useEffect(() => {
    function onScroll() { setScrolled(window.scrollY > 4); }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close user menu on outside click
  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // Close drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
    setUserMenuOpen(false);
  }, [router.pathname]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [drawerOpen]);

  function isActive(href: string) {
    return router.pathname === href || router.pathname.startsWith(href + '/');
  }

  function handleLogout() {
    setUserMenuOpen(false);
    api.logout();
  }

  return (
    <>
      {/* ── Top bar ── */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          height: 'var(--nav-height)',
          background: scrolled ? 'rgba(255,255,255,0.92)' : '#ffffff',
          backdropFilter: scrolled ? 'blur(12px)' : 'none',
          borderBottom: '1px solid var(--color-border)',
          boxShadow: scrolled ? 'var(--shadow-sm)' : 'none',
          transition: 'box-shadow var(--transition-base), background var(--transition-base)',
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            height: '100%',
            padding: '0 20px',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          {/* Logo */}
          <Link
            href="/diagnose"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              textDecoration: 'none',
              marginRight: 8,
            }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                flexShrink: 0,
              }}
              aria-hidden="true"
            >
              <Activity size={16} strokeWidth={2} />
            </div>
            <span
              style={{
                fontWeight: 700,
                fontSize: 16,
                color: 'var(--color-text-primary)',
                letterSpacing: '-0.3px',
              }}
            >
              DermaDx AI
            </span>
          </Link>

          {/* Desktop nav links */}
          <nav
            aria-label="Main navigation"
            style={{
              display: 'none',
              alignItems: 'center',
              gap: 2,
            }}
            className="desktop-nav"
          >
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 12px',
                  borderRadius: 8,
                  fontSize: 14,
                  fontWeight: isActive(item.href) ? 600 : 500,
                  color: isActive(item.href) ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                  background: isActive(item.href) ? 'var(--color-primary-light)' : 'transparent',
                  textDecoration: 'none',
                  transition: 'all var(--transition-fast)',
                }}
                onMouseEnter={(e) => {
                  if (!isActive(item.href)) {
                    (e.currentTarget as HTMLElement).style.background = 'var(--color-border-light)';
                    (e.currentTarget as HTMLElement).style.color = 'var(--color-text-primary)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive(item.href)) {
                    (e.currentTarget as HTMLElement).style.background = 'transparent';
                    (e.currentTarget as HTMLElement).style.color = 'var(--color-text-secondary)';
                  }
                }}
              >
                {item.icon}
                {item.label}
              </Link>
            ))}
          </nav>

          <span style={{ flex: 1 }} />

          {/* User menu — desktop */}
          <div ref={userMenuRef} style={{ position: 'relative' }} className="desktop-user">
            <button
              onClick={() => setUserMenuOpen((v) => !v)}
              aria-expanded={userMenuOpen}
              aria-haspopup="true"
              aria-label="User menu"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 10px',
                border: '1px solid var(--color-border)',
                borderRadius: 8,
                background: '#fff',
                color: 'var(--color-text-secondary)',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all var(--transition-fast)',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--color-primary)';
                (e.currentTarget as HTMLElement).style.color = 'var(--color-text-primary)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.borderColor = 'var(--color-border)';
                (e.currentTarget as HTMLElement).style.color = 'var(--color-text-secondary)';
              }}
            >
              <div
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: 'var(--color-primary-light)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--color-primary)',
                  fontSize: 11,
                  fontWeight: 700,
                }}
                aria-hidden="true"
              >
                U
              </div>
              <ChevronDown
                size={13}
                strokeWidth={2}
                aria-hidden="true"
                style={{
                  transition: 'transform var(--transition-fast)',
                  transform: userMenuOpen ? 'rotate(180deg)' : 'none',
                }}
              />
            </button>

            {/* Dropdown */}
            {userMenuOpen && (
              <div
                role="menu"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  right: 0,
                  minWidth: 160,
                  background: '#fff',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-lg)',
                  boxShadow: 'var(--shadow-md)',
                  padding: '6px',
                  animation: 'fadeIn 0.15s ease both',
                }}
              >
                <button
                  role="menuitem"
                  onClick={handleLogout}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '9px 12px',
                    border: 'none',
                    borderRadius: 8,
                    background: 'none',
                    color: 'var(--color-error)',
                    fontSize: 14,
                    fontWeight: 500,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'background var(--transition-fast)',
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = 'var(--color-error-bg)'; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = 'none'; }}
                >
                  <LogOut size={15} strokeWidth={2} aria-hidden="true" />
                  Sign out
                </button>
              </div>
            )}
          </div>

          {/* Hamburger — mobile */}
          <button
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            className="mobile-menu-btn"
            style={{
              display: 'none',
              alignItems: 'center',
              justifyContent: 'center',
              width: 40,
              height: 40,
              border: '1px solid var(--color-border)',
              borderRadius: 8,
              background: '#fff',
              color: 'var(--color-text-secondary)',
              cursor: 'pointer',
            }}
          >
            <Menu size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* ── Mobile drawer backdrop ── */}
      {drawerOpen && (
        <div
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'rgba(15,23,42,0.4)',
            backdropFilter: 'blur(2px)',
            animation: 'fadeIn 0.2s ease both',
          }}
        />
      )}

      {/* ── Mobile drawer ── */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          zIndex: 70,
          width: 280,
          background: '#fff',
          boxShadow: 'var(--shadow-lg)',
          display: 'flex',
          flexDirection: 'column',
          transform: drawerOpen ? 'translateX(0)' : 'translateX(-100%)',
          transition: 'transform 0.25s cubic-bezier(0.22,1,0.36,1)',
        }}
      >
        {/* Drawer header */}
        <div
          style={{
            height: 'var(--nav-height)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 20px',
            borderBottom: '1px solid var(--color-border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
              }}
              aria-hidden="true"
            >
              <Activity size={14} strokeWidth={2} />
            </div>
            <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--color-text-primary)' }}>
              DermaDx AI
            </span>
          </div>
          <button
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation menu"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 36,
              height: 36,
              border: 'none',
              borderRadius: 8,
              background: 'var(--color-border-light)',
              color: 'var(--color-text-secondary)',
              cursor: 'pointer',
            }}
          >
            <X size={16} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {/* Drawer nav items */}
        <nav
          aria-label="Mobile navigation"
          style={{ flex: 1, padding: '12px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 14px',
                borderRadius: 10,
                fontSize: 15,
                fontWeight: isActive(item.href) ? 600 : 500,
                color: isActive(item.href) ? 'var(--color-primary)' : 'var(--color-text-secondary)',
                background: isActive(item.href) ? 'var(--color-primary-light)' : 'transparent',
                textDecoration: 'none',
                minHeight: 48,
                transition: 'all var(--transition-fast)',
              }}
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Drawer footer */}
        <div style={{ padding: '12px', borderTop: '1px solid var(--color-border)' }}>
          <button
            onClick={handleLogout}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '12px 14px',
              border: 'none',
              borderRadius: 10,
              background: 'var(--color-error-bg)',
              color: 'var(--color-error)',
              fontSize: 15,
              fontWeight: 500,
              cursor: 'pointer',
              minHeight: 48,
            }}
          >
            <LogOut size={16} strokeWidth={2} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>

      {/* ── Responsive styles ── */}
      <style>{`
        @media (min-width: 768px) {
          .desktop-nav { display: flex !important; }
          .desktop-user { display: block !important; }
          .mobile-menu-btn { display: none !important; }
        }
        @media (max-width: 767px) {
          .desktop-nav { display: none !important; }
          .desktop-user { display: none !important; }
          .mobile-menu-btn { display: flex !important; }
        }
      `}</style>
    </>
  );
}
