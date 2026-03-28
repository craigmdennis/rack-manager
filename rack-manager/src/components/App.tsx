import { useEffect, useState } from 'react';
import { useStore } from '../store/store';
import { GlobalNav } from './GlobalNav';
import { RackPanel } from './Rack/RackPanel';
import { DetailPanel } from './Detail/DetailPanel';
import { GamesTab } from './Detail/GamesTab';
import { MobileDetailSheet } from './Detail/MobileDetailSheet';

type MobileView = 'rack' | 'games';

export function App() {
  const theme = useStore((s) => s.theme);
  const [mobileView, setMobileView] = useState<MobileView>('rack');
  function switchTab(view: MobileView) {
    setMobileView(view);
    if (view === 'rack') {
      document.querySelector('.rack-panel')?.scrollTo(0, 0);
    } else {
      document.querySelector('.mobile-games-view')?.scrollTo(0, 0);
    }
  }

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <div className="app-shell">
      <GlobalNav />
      <div className="app-layout">
      {/* Desktop: side-by-side */}
      <RackPanel className={mobileView !== 'rack' ? 'mobile-hidden' : ''} />
      <div className="detail-desktop">
        <DetailPanel />
      </div>

      {/* Mobile: full-screen games view */}
      <div className={`mobile-games-view ${mobileView === 'games' ? '' : 'mobile-hidden'}`}>
        <GamesTab />
      </div>

      {/* Mobile: bottom sheet for device details */}
      <MobileDetailSheet />

      {/* Mobile: bottom nav bar */}
      <nav className="mobile-nav">
        <button
          className={`mobile-nav-btn ${mobileView === 'rack' ? 'active' : ''}`}
          onClick={() => switchTab('rack')}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="2" width="14" height="16" rx="1.5" />
            <line x1="3" y1="7" x2="17" y2="7" />
            <line x1="3" y1="12" x2="17" y2="12" />
            <circle cx="15" cy="4.5" r="0.75" fill="currentColor" stroke="none" />
            <circle cx="15" cy="9.5" r="0.75" fill="currentColor" stroke="none" />
            <circle cx="15" cy="14.5" r="0.75" fill="currentColor" stroke="none" />
          </svg>
          <span>Rack</span>
        </button>
        <button
          className={`mobile-nav-btn ${mobileView === 'games' ? 'active' : ''}`}
          onClick={() => switchTab('games')}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 11h4M8 9v4" />
            <line x1="15" y1="12" x2="15.01" y2="12" />
            <line x1="18" y1="10" x2="18.01" y2="10" />
            <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z" />
          </svg>
          <span>Games</span>
        </button>
      </nav>
      </div>
    </div>
  );
}
