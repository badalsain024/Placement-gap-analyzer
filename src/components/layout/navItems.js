/** Sidebar definition. `lock: true` means the route needs a completed assessment. */
export const NAV = [
  { to: '/dashboard',  label: 'Dashboard',       icon: 'dashboard', lock: false },
  { to: '/profile',    label: 'My profile',       icon: 'user',      lock: false },
  { to: '/assessment', label: 'Assessment',       icon: 'clipboard', lock: false },
  { to: '/analysis',   label: 'AI skill analysis',icon: 'brain',     lock: true  },
  { to: '/gaps',       label: 'Skill gaps',       icon: 'gap',       lock: true  },
  { to: '/roles',      label: 'Job matching',     icon: 'target',    lock: true  },
  { to: '/companies',  label: 'Companies',        icon: 'building',  lock: true  },
  { to: '/roadmap',    label: 'AI roadmap',       icon: 'map',       lock: true  },
  { to: '/progress',   label: 'Progress',         icon: 'trend',     lock: true  },
  { to: '/resume',     label: 'Resume',            icon: 'resume',    lock: false },
  { to: '/settings',   label: 'Settings',         icon: 'shield',    lock: false },
];

/** Routes that stay locked until an assessment exists. */
export const LOCKED_ROUTES = NAV.filter((n) => n.lock).map((n) => n.to).concat('/result');
