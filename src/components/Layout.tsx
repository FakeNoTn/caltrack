import React from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useProfileStore } from '../store/profileStore';
import { usePwaStore } from '../store/pwaStore';
import { useToastStore } from '../store/toastStore';
import './Layout.css';

export default function Layout() {
  const { profile } = useProfileStore();
  const { deferredPrompt, clearPrompt } = usePwaStore();
  const { showToast } = useToastStore();

  React.useEffect(() => {
    if (profile?.theme) {
      document.documentElement.setAttribute('data-theme', profile.theme);
    }
  }, [profile?.theme]);

  if (!profile) return null;

  // Derive initials for avatar
  const initials = profile.name.slice(0, 2).toUpperCase() || 'U';

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') clearPrompt();
    } else {
      // iOS / unsupported
      showToast('To install: Tap Share, then "Add to Home Screen"', 'info');
    }
  };

  const NAV_ITEMS = [
    {
      to: '/dashboard',
      label: 'Home',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
          <polyline points="9 22 9 12 15 12 15 22"/>
        </svg>
      ),
    },
    {
      to: '/history',
      label: 'History',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/>
          <line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
      ),
    },
    {
      to: '/log/photo',
      label: 'Log Food',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
          <circle cx="12" cy="13" r="4"/>
        </svg>
      ),
    },
    {
      to: '/settings',
      label: 'Settings',
      icon: (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.07 4.93l-1.42 1.42M4.93 4.93l1.42 1.42M12 2v2M12 20v2M2 12h2M20 12h2M4.93 19.07l1.42-1.42M19.07 19.07l-1.42-1.42"/>
        </svg>
      ),
    },
  ];

  const location = useLocation();

  const renderNavItems = () => NAV_ITEMS.map((item) => {
    const isLogRoute = item.to.startsWith('/log') && location.pathname.startsWith('/log');
    return (
      <NavLink
        key={item.to}
        to={item.to}
        className={({ isActive }) => `nav-item ${isActive || isLogRoute ? 'active' : ''}`}
      >
        <span className="nav-icon">{item.icon}</span>
        <span className="nav-label">{item.label}</span>
      </NavLink>
    );
  });

  return (
    <div className="layout">
      {/* Top header */}
      <header className="top-header">
        <div className="header-inner">
          
          <div className="header-left">
            <div className="avatar-btn">
               <span className="avatar-text">{initials}</span>
            </div>
            <span className="header-name">{profile.name}</span>
          </div>

          <div className="header-right desktop-nav">
             {renderNavItems()}
          </div>
          
          <div className="header-right mobile-date">
             <div className="header-date">{formatHeaderDate()}</div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="main-content">
        <Outlet />
      </main>

      {/* Bottom nav */}
      <nav className="bottom-nav">
        {renderNavItems()}
      </nav>
    </div>
  );
}

function formatHeaderDate(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}
