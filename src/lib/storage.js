import { DOMAINS, TIMELINES } from '../data/roles.js';

export const STORAGE_KEY = 'apsga.v2';

export const EMPTY_STATE = {
  user: null,
  session: false,
  setupDone: false,
  useBackend: false,
  token: null,
  profile: {
    cgpa: '', tenth: '', twelfth: '', backlogs: '0',
    role: 'fullstack', domain: DOMAINS[0],
    studyMinutes: 120, timeline: TIMELINES[1],
    projects: [], certs: [],
  },
  skills: [],
  attempts: [],
  roadmap: null,
  doneTasks: {},
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_STATE, profile: { ...EMPTY_STATE.profile } };
    const parsed = JSON.parse(raw);
    return { ...EMPTY_STATE, ...parsed, profile: { ...EMPTY_STATE.profile, ...parsed.profile } };
  } catch {
    return { ...EMPTY_STATE, profile: { ...EMPTY_STATE.profile } };
  }
}

export function saveState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

export function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('token');
    localStorage.removeItem('apsga.v1'); // clean up old key
  } catch {}
}
