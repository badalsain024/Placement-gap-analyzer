import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext.jsx';
import { roleById } from '../../data/roles.js';
import Button from '../ui/Button.jsx';
import Icon from '../ui/Icon.jsx';
import { NAV } from './navItems.js';

export default function Shell({ children }) {
  const { data, hasAssessment, reset } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => { setOpen(false); }, [pathname]);

  const activePath = pathname === '/result' ? '/assessment' : pathname;

  const logout = () => {
    reset();
    navigate('/');
  };

  const avatar = data.user?.avatar;
  const initials = (data.user?.name || 'S').slice(0, 1).toUpperCase();

  const nav = (
    <nav className="space-y-1">
      {NAV.map((n) => {
        const locked = n.lock && !hasAssessment;
        const active = activePath === n.to;
        return (
          <button key={n.to} onClick={() => navigate(locked ? '/assessment' : n.to)}
            title={locked ? 'Complete the assessment to unlock' : undefined}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition-colors ${active ? 'bg-brand/15 text-indigo-200' : locked ? 'text-muted/50 hover:bg-white/[0.03]' : 'text-muted hover:bg-white/5 hover:text-ink'}`}>
            <Icon name={n.icon} size={17} />
            <span className="flex-1 text-left">{n.label}</span>
            {locked && <Icon name="lock" size={14} />}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="hidden border-r border-line bg-panel/60 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="flex items-center gap-2.5 border-b border-line px-5 py-4">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand/15 text-brand"><Icon name="logo" size={19} /></span>
          <div className="text-[13.5px] font-bold leading-tight">Skill Gap<br />Analyzer</div>
        </div>
        <div className="flex-1 overflow-y-auto p-3">{nav}</div>
        <div className="border-t border-line p-3">
          <div className="mb-2 flex items-center gap-2.5 rounded-xl bg-panel2 px-3 py-2.5">
            {avatar ? (
              <img src={avatar} alt="avatar" className="h-8 w-8 rounded-lg object-cover" />
            ) : (
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-violet2/15 text-[12px] font-bold text-violet-300">{initials}</span>
            )}
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold">{data.user?.name}</div>
              <div className="truncate text-[11px] text-muted">{roleById(data.profile.role).name}</div>
            </div>
          </div>
          <Button variant="quiet" size="sm" className="w-full" onClick={logout}><Icon name="logout" size={15} />Log out</Button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/90 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen((o) => !o)} className="rounded-lg p-2 text-muted hover:bg-white/5"><Icon name="menu" /></button>
          <span className="text-[14px] font-bold">Skill Gap Analyzer</span>
          <button onClick={logout} className="rounded-lg p-2 text-muted hover:bg-white/5"><Icon name="logout" /></button>
        </header>
        {open && <div className="border-b border-line bg-panel p-3 lg:hidden">{nav}</div>}
        <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:py-9">{children}</main>
      </div>
    </div>
  );
}
