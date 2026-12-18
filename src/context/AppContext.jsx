import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, profileApi, assessmentApi, roadmapApi } from '../lib/api.js';
import { EMPTY_STATE, loadState, saveState, clearState } from '../lib/storage.js';

const AppCtx = createContext(null);

function normRoadmap(roadmap) {
  if (!roadmap) return null;
  return {
    ...roadmap,
    doneTasks: roadmap.doneTasks
      ? Object.fromEntries(Object.entries(roadmap.doneTasks))
      : {},
  };
}

export function AppProvider({ children }) {
  const [data,    setData]    = useState(loadState);
  const [loading, setLoading] = useState(false);

  useEffect(() => { saveState(data); }, [data]);

  // On mount: restore session from backend if token exists
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token || data.session) return;
    (async () => {
      setLoading(true);
      try {
        const { user }     = await authApi.me();
        const { profile }  = await profileApi.get();
        const { attempts } = await assessmentApi.history();
        const { roadmap }  = await roadmapApi.get();
        const rm           = normRoadmap(roadmap);
        setData((prev) => ({
          ...prev,
          session: true, useBackend: true, token,
          user,
          setupDone: profile?.setupDone || false,
          profile:   { ...EMPTY_STATE.profile, ...profile },
          skills:    profile?.skills || [],
          attempts:  attempts || [],
          roadmap:   rm,
          doneTasks: rm?.doneTasks || {},
        }));
      } catch {
        localStorage.removeItem('token');
      } finally {
        setLoading(false);
      }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const update = useCallback((fn) => {
    setData((prev) => (typeof fn === 'function' ? fn(prev) : { ...prev, ...fn }));
  }, []);

  const loginWithBackend = useCallback(async (email, password) => {
    const { token, user } = await authApi.login({ email, password });
    localStorage.setItem('token', token);
    const { profile }  = await profileApi.get();
    const { attempts } = await assessmentApi.history();
    const { roadmap }  = await roadmapApi.get();
    const rm           = normRoadmap(roadmap);
    setData((prev) => ({
      ...prev,
      session: true, useBackend: true, token,
      user,
      setupDone: profile?.setupDone || false,
      profile:   { ...EMPTY_STATE.profile, ...profile },
      skills:    profile?.skills || [],
      attempts:  attempts || [],
      roadmap:   rm,
      doneTasks: rm?.doneTasks || {},
    }));
  }, []);

  const registerWithBackend = useCallback(async (fields) => {
    const { token, user } = await authApi.register(fields);
    localStorage.setItem('token', token);
    setData((prev) => ({
      ...prev,
      session: true, useBackend: true, token,
      user,
      setupDone: false,
      profile:   { ...EMPTY_STATE.profile },
      skills:    [],
      attempts:  [],
      roadmap:   null,
      doneTasks: {},
    }));
  }, []);

  const refreshFromBackend = useCallback(async () => {
    if (!data.useBackend) return;
    try {
      const { profile }  = await profileApi.get();
      const { attempts } = await assessmentApi.history();
      const { roadmap }  = await roadmapApi.get();
      const rm           = normRoadmap(roadmap);
      setData((prev) => ({
        ...prev,
        setupDone: profile?.setupDone || false,
        profile:   { ...EMPTY_STATE.profile, ...profile },
        skills:    profile?.skills || [],
        attempts:  attempts || [],
        roadmap:   rm,
        doneTasks: rm?.doneTasks || {},
      }));
    } catch (e) {
      console.error('refreshFromBackend error:', e.message);
    }
  }, [data.useBackend]);

  const reset = useCallback(() => {
    clearState();
    setData({ ...EMPTY_STATE, profile: { ...EMPTY_STATE.profile } });
  }, []);

  const latest = data.attempts[data.attempts.length - 1] || null;
  const first  = data.attempts[0] || null;

  return (
    <AppCtx.Provider value={{
      data, update, reset, loading,
      latest, first,
      hasAssessment: data.attempts.length > 0,
      loginWithBackend,
      registerWithBackend,
      refreshFromBackend,
    }}>
      {children}
    </AppCtx.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error('useApp must be inside <AppProvider>');
  return ctx;
}
