'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

export type Lang = 'en' | 'hi';

const NAV = [
  { href: '/dashboard', icon: '▦', en: 'Dashboard', hi: 'डैशबोर्ड' },
  { href: '/assistant', icon: '✦', en: 'Assistant', hi: 'सहायक' },
  { href: '/hospitaldiscovery', icon: '⌕', en: 'Discover', hi: 'अस्पताल' },
  { href: '/estimate', icon: '₹', en: 'Estimate', hi: 'खर्च अनुमान' },
  { href: '/journey', icon: '↝', en: 'Journey', hi: 'यात्रा' },
  { href: '/reports', icon: '▤', en: 'Reports', hi: 'रिपोर्ट' },
  { href: '/compare', icon: '⚖', en: 'Compare', hi: 'तुलना' },
  { href: '/profile', icon: '◉', en: 'Profile', hi: 'प्रोफ़ाइल' },
];

export default function AppShell({
  lang,
  onLang,
  children,
}: {
  lang: Lang;
  onLang: (lang: Lang) => void;
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="db-shell">
      <header className="db-topbar">
       <Link className="brand" href="/dashboard" aria-label="HealthCare+ home">
  <span className="brand-mark" aria-hidden="true">
    <span className="brand-cross" />
    <span className="brand-heart">♥</span>
  </span>
  <span className="brand-copy">
    <strong>
      HealthCare<span>+</span>
    </strong>
    <small>{lang === 'hi' ? 'खोजें · तुलना करें · देखभाल' : 'Find · Compare · Care'}</small>
  </span>
</Link>
        <div className="db-top-actions">
          <div className="db-lang" role="group" aria-label="Language">
            <button
              type="button"
              className={`db-lang-btn ${lang === 'en' ? 'active' : ''}`}
              onClick={() => onLang('en')}
            >
              English
            </button>
            <button
              type="button"
              className={`db-lang-btn ${lang === 'hi' ? 'active' : ''}`}
              onClick={() => onLang('hi')}
            >
              हिन्दी
            </button>
          </div>

          <Link className="db-emergency" href="/emergency">
            <span className="db-dot" aria-hidden="true" />
            {lang === 'hi' ? 'इमरजेंसी' : 'Emergency'}
          </Link>
        </div>
      </header>

      <div className="db-body">
        <aside className="db-sidebar" aria-label="Main navigation">
          <nav className="db-nav-list">
            {NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`db-nav ${active ? 'active' : ''}`}
                >
                  <span className="db-nav-icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="db-nav-label">{lang === 'hi' ? item.hi : item.en}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="db-main">{children}</div>
      </div>
    </div>
  );
}