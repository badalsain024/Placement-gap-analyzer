const BASE = import.meta.env.VITE_API_URL || '/api';

function getToken() { return localStorage.getItem('token'); }

async function request(method, path, body, isFormData = false) {
  const headers = {};
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!isFormData) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: isFormData ? body : body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

export const api = {
  get:    (path)       => request('GET',    path),
  post:   (path, body) => request('POST',   path, body),
  put:    (path, body) => request('PUT',    path, body),
  patch:  (path, body) => request('PATCH',  path, body),
  delete: (path)       => request('DELETE', path),
  upload: (path, form) => request('POST',   path, form, true),
};

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login:    (data) => api.post('/auth/login', data),
  me:       ()     => api.get('/auth/me'),
};

export const profileApi = {
  get:          ()     => api.get('/profile'),
  update:       (data) => api.put('/profile', data),
  uploadAvatar: (form) => api.upload('/profile/avatar', form),
  removeAvatar: ()     => api.delete('/profile/avatar'),
};

export const assessmentApi = {
  start:    ()      => api.get('/assessment/start'),
  question: (index) => api.post('/assessment/question', { index }),
  next:     (body)  => api.post('/assessment/next', body),
  submit:   (body)  => api.post('/assessment/submit', body),
  history:  ()      => api.get('/assessment/history'),
  latest:   ()      => api.get('/assessment/latest'),
};

export const analysisApi = { get: () => api.get('/analysis') };

export const roadmapApi = {
  get:    ()       => api.get('/roadmap'),
  build:  ()       => api.post('/roadmap/build'),
  toggle: (taskId) => api.post('/roadmap/toggle', { taskId }),
  checkpointStatus:   (week)         => api.get(`/roadmap/${week}/checkpoint/status`),
  checkpointStart:    (week)         => api.post(`/roadmap/${week}/checkpoint/start`),
  checkpointQuestion: (week, index)  => api.post(`/roadmap/${week}/checkpoint/question`, { index }),
  checkpointSubmit:   (week, body)   => api.post(`/roadmap/${week}/checkpoint/submit`, body),
  checkpointHistory:  (week)         => api.get(`/roadmap/${week}/checkpoint/history`),
};

export const progressApi = {
  get:    () => api.get('/progress'),
  weekly: () => api.get('/progress/weekly'),
};

export const dashboardApi = { get: () => api.get('/dashboard') };

function downloadFile(path) {
  const token = getToken();
  return fetch(`${BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  }).then(async (res) => {
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || `Download failed (${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = res.headers.get('Content-Disposition')?.match(/filename="?([^";]+)"?/i)?.[1] || 'resume';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
}

function uploadWithProgress(path, form, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE}${path}`);
    const token = getToken();
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    });
    xhr.addEventListener('load', () => {
      let data = {};
      try { data = JSON.parse(xhr.responseText); } catch { data = {}; }
      if (xhr.status < 200 || xhr.status >= 300) reject(new Error(data.message || `Upload failed (${xhr.status})`));
      else resolve(data);
    });
    xhr.addEventListener('error', () => reject(new Error('Upload failed. Check your connection and try again.')));
    xhr.addEventListener('abort', () => reject(new Error('Upload was cancelled.')));
    xhr.send(form);
  });
}

export const resumeApi = {
  list: () => api.get('/resumes'),
  get: (id) => api.get(`/resumes/${id}`),
  create: (data) => api.post('/resumes', data),
  update: (id, data) => api.put(`/resumes/${id}`, data),
  remove: (id) => api.delete(`/resumes/${id}`),
  upload: (form, progress) => uploadWithProgress('/resumes/upload', form, progress),
  analyze: (id, targetRole) => api.post(`/resumes/${id}/analyze`, { targetRole }),
  history: (id) => api.get(`/resumes/analysis/history${id ? `?resumeId=${encodeURIComponent(id)}` : ''}`),
  decideSuggestion: (analysisId, suggestionId, decision) =>
    api.patch(`/resumes/analysis/${analysisId}/suggestions/${encodeURIComponent(suggestionId)}`, { decision }),
  confirmSkills: (resumeId, skillIds) => api.put(`/resumes/${resumeId}/skills/confirm`, { skillIds }),
  startSkillVerification: (resumeId, skillIds) =>
    api.post(`/resumes/${resumeId}/skill-verification/start`, { skillIds }),
  skillAssessment: (resumeId, assessmentId) =>
    api.get(`/resumes/${resumeId}/skill-verification/${assessmentId}`),
  skillVerificationBatch: (resumeId, batchId) =>
    api.get(`/resumes/${resumeId}/skill-verification/batch/${encodeURIComponent(batchId)}`),
  answerSkillQuestion: (resumeId, assessmentId, questionId, answer) =>
    api.post(`/resumes/${resumeId}/skill-verification/${assessmentId}/answer`, { questionId, answer }),
  submitSkillAssessment: (resumeId, assessmentId) =>
    api.post(`/resumes/${resumeId}/skill-verification/${assessmentId}/submit`, {}),
  skillHistory: (resumeId) => api.get(`/resumes/${resumeId}/skill-verification/history`),
  skillVerificationHistory: () => api.get('/resumes/verification/history'),
  verificationDashboard: () => api.get('/resumes/verification/dashboard'),
  download: (id) => downloadFile(`/resumes/${id}/original`),
  exportPdf: (id) => downloadFile(`/resumes/${id}/export.pdf`),
};
