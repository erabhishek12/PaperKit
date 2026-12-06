import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { HashRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import ToolPage from './pages/ToolPage';
import Recent from './pages/Recent';
import Settings from './pages/Settings';
import About from './pages/About';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import Support from './pages/Support';
import Login from './pages/Login';
import Profile from './pages/Profile';
import Admin from './pages/Admin';
import Toolbox from './pages/Toolbox';
import Footer from './components/Footer';
import { Logo, Icon } from './components/Icons';
import Toaster from './components/Toaster';
import ToolSearch from './components/ToolSearch';
import NotificationBell from './components/NotificationBell';
import SharePrompt from './components/SharePrompt';
import PosterPopup from './components/PosterPopup';
import { getSettings, setSettings, getNavPref } from './lib/history';
import { applyAppearance } from './lib/appearance';
import { tap, select } from './lib/haptics';
import { isNative } from './lib/fileio';
import { AccountProvider, useAccount } from './lib/account';

// Android hardware back: navigate back, or exit from the home screen.
function BackHandler() {
  useEffect(() => {
    if (!isNative()) return;
    let listener;
    (async () => {
      const { App: CapApp } = await import('@capacitor/app');
      listener = await CapApp.addListener('backButton', () => {
        const path = window.location.hash.replace(/^#/, '') || '/';
        if (path === '/' || path === '') CapApp.exitApp();
        else window.history.back();
      });
    })();
    return () => { listener?.remove(); };
  }, []);
  return null;
}

function useTheme() {
  const [theme, setTheme] = useState(getSettings().theme);
  useEffect(() => {
    const apply = () => {
      const t = getSettings().theme;
      setTheme(t);
      const dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.dataset.theme = dark ? 'dark' : 'light';
      applyAppearance(); // accent is theme-aware — re-derive after theme flips
    };
    apply();
    window.addEventListener('paperkit:settings', apply);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => { window.removeEventListener('paperkit:settings', apply); mq.removeEventListener('change', apply); };
  }, []);
  return theme;
}

const navClass = ({ isActive }) => (isActive ? 'navlink navlink--on' : 'navlink');
const tabClass = ({ isActive }) => (isActive ? 'tab tab--on' : 'tab');

const NAV_ITEMS = [
  { to: '/', end: true, icon: 'file', label: 'PDF Tools', tab: 'PDF' },
  { to: '/images', icon: 'image', label: 'Image Tools', tab: 'Image' },
  { to: '/daily', icon: 'sparkle', label: 'Daily Tools', tab: 'Daily' },
  { to: '/toolbox', icon: 'grid', label: 'Toolbox', tab: 'Toolbox' },
  { to: '/recent', icon: 'clock', label: 'Recent', tab: 'Recent' },
];

// Segmented top navigation with a pill that slides to the active destination.
function TopNav({ items }) {
  const navRef = useRef(null);
  const [ind, setInd] = useState({ left: 0, width: 0, ready: false });
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return undefined;
    const measure = () => {
      const on = nav.querySelector('.navlink--on');
      if (on) setInd({ left: on.offsetLeft, width: on.offsetWidth, ready: true });
    };
    measure();
    const t = setTimeout(measure, 60);
    window.addEventListener('resize', measure);
    return () => { clearTimeout(t); window.removeEventListener('resize', measure); };
  }, [pathname, items]);
  return (
    <nav className="topbar__nav" ref={navRef} aria-label="Primary">
      <span className="topbar__indicator" style={{ transform: `translateX(${ind.left}px)`, width: ind.width, opacity: ind.ready ? 1 : 0 }} aria-hidden="true" />
      {items.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} className={navClass} onClick={select}>
          <Icon name={n.icon} size={17} /> {n.label}
        </NavLink>
      ))}
    </nav>
  );
}

// Vertical left rail (desktop) — same destinations, sliding pill moves on Y.
function RailNav({ items }) {
  const navRef = useRef(null);
  const [ind, setInd] = useState({ top: 0, height: 0, ready: false });
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return undefined;
    const measure = () => {
      const on = nav.querySelector('.navlink--on');
      if (on) setInd({ top: on.offsetTop, height: on.offsetHeight, ready: true });
    };
    measure();
    const t = setTimeout(measure, 60);
    window.addEventListener('resize', measure);
    return () => { clearTimeout(t); window.removeEventListener('resize', measure); };
  }, [pathname, items]);
  return (
    <nav className="rail__nav" ref={navRef} aria-label="Primary">
      <span className="rail__indicator" style={{ transform: `translateY(${ind.top}px)`, height: ind.height, opacity: ind.ready ? 1 : 0 }} aria-hidden="true" />
      {items.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} className={navClass} onClick={select}>
          <Icon name={n.icon} size={18} /> {n.label}
        </NavLink>
      ))}
    </nav>
  );
}

function useTopbarScroll() {
  useEffect(() => {
    const onScroll = () => {
      const bar = document.querySelector('.topbar');
      if (bar) bar.classList.toggle('topbar--scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }, [pathname]);
  return null;
}

const THEME_CYCLE = ['system', 'light', 'dark'];
const THEME_ICON = { system: 'auto', light: 'sun', dark: 'moon' };
const THEME_LABEL = { system: 'Auto theme', light: 'Light theme', dark: 'Dark theme' };

function Shell() {
  const theme = useTheme();
  useTopbarScroll();
  const { pathname } = useLocation();
  const { isAdmin, user } = useAccount();
  const [searchOpen, setSearchOpen] = useState(false);
  const [ui, setUi] = useState(getSettings());
  const [navPref, setNavPrefState] = useState(getNavPref(user?.id));

  useEffect(() => {
    const on = () => { applyAppearance(); setUi(getSettings()); setNavPrefState(getNavPref(user?.id)); };
    on();
    window.addEventListener('paperkit:settings', on);
    return () => window.removeEventListener('paperkit:settings', on);
  }, [user?.id]);

  // Toolbox is hidden from the navbar unless this user opted in (Settings).
  const navItems = navPref.toolboxInNav ? NAV_ITEMS : NAV_ITEMS.filter((n) => n.to !== '/toolbox');

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen((v) => !v); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const cycleTheme = () => {
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(theme) + 1) % THEME_CYCLE.length];
    tap();
    setSettings({ theme: next });
    window.dispatchEvent(new CustomEvent('paperkit:toast', { detail: { id: Date.now(), kind: 'info', message: THEME_LABEL[next], ms: 1600 } }));
  };

  const isAuthRoute = pathname === '/login' || pathname === '/profile';

  return (
    <>
      <ScrollTop />
      <BackHandler />
      <Toaster />
      <ToolSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
      {!isAuthRoute && <SharePrompt />}
      {!isAuthRoute && <PosterPopup />}
      <div className="shell">
        {!isAuthRoute && !ui.hideTopbar && (
          <header className="topbar">
            <NavLink to="/" className="topbar__brand">
              <Logo size={30} />
              <span>PaperKit</span>
            </NavLink>
            <TopNav items={navItems} />
            <div className="topbar__actions">
              <button className="topbar__search" onClick={() => setSearchOpen(true)} aria-label="Search tools" title="Search tools (Ctrl+K)">
                <Icon name="search" size={17} />
                <span className="topbar__searchlabel">Search</span>
                <kbd className="topbar__kbd">Ctrl K</kbd>
              </button>
              <NotificationBell />
              <button className="topbar__action" onClick={cycleTheme} aria-label={`Theme: ${theme}. Tap to change.`} title={THEME_LABEL[theme]}>
                <Icon name={THEME_ICON[theme] || 'auto'} size={19} />
              </button>
              <NavLink to="/settings" className={({ isActive }) => `topbar__action ${isActive ? 'topbar__action--on' : ''}`} aria-label="Settings" title="Settings">
                <Icon name="settings" size={19} />
              </NavLink>
            </div>
          </header>
        )}

        {!isAuthRoute && ui.navStyle === 'left' && (
          <aside className="rail glass" aria-label="Sidebar">
            <NavLink to="/" className="rail__brand">
              <Logo size={32} />
              <span>PaperKit</span>
            </NavLink>
            <RailNav items={navItems} />
            <div className="rail__foot">
              <button className="rail__action" onClick={() => setSearchOpen(true)} title="Search tools (Ctrl+K)">
                <Icon name="search" size={17} /> Search
              </button>
              <button className="rail__action" onClick={cycleTheme} title={THEME_LABEL[theme]}>
                <Icon name={THEME_ICON[theme] || 'auto'} size={17} /> {THEME_LABEL[theme]}
              </button>
              {isAdmin && (
                <NavLink to="/admin" className={({ isActive }) => `rail__action ${isActive ? 'rail__action--on' : ''}`} onClick={select}>
                  <Icon name="shield" size={17} /> Admin
                </NavLink>
              )}
              <NavLink to="/settings" className={({ isActive }) => `rail__action ${isActive ? 'rail__action--on' : ''}`} onClick={select}>
                <Icon name="settings" size={17} /> Settings
              </NavLink>
            </div>
          </aside>
        )}

        <main className="main" id="main">
          <div className="main__inner">
          <Routes>
            <Route path="/" element={<Home kind="pdf" />} />
            <Route path="/images" element={<Home kind="image" />} />
            <Route path="/daily" element={<Home kind="daily" />} />
            <Route path="/toolbox" element={<Toolbox />} />
            <Route path="/tool/:id" element={<ToolPage />} />
            <Route path="/recent" element={<Recent />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/login" element={<Login />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/about" element={<About />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/support" element={<Support />} />
          </Routes>
          {!isAuthRoute && <Footer />}
          </div>
        </main>

        {!isAuthRoute && (
          <nav className="tabbar">
            {navItems.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end} className={tabClass} onClick={select}>
                <Icon name={n.icon} size={22} /><span>{n.tab}</span>
              </NavLink>
            ))}
            <NavLink to="/settings" className={tabClass} onClick={select}><Icon name="settings" size={22} /><span>Settings</span></NavLink>
          </nav>
        )}
      </div>
    </>
  );
}

export default function App() {
  return (
    <AccountProvider>
      <HashRouter>
        <Shell />
      </HashRouter>
    </AccountProvider>
  );
}
