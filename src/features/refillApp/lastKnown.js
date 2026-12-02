const KEY = 'hedix.refill.lastKnown.v1';

export function saveLastKnown(userId, session) {
  try {
    const slim = { ...session, scans: [] };
    localStorage.setItem(
      KEY,
      JSON.stringify({
        userId,
        sessionId: session.id,
        savedAt: new Date().toISOString(),
        session: slim,
      }),
    );
  } catch {
    /* storage full or blocked: the app works without it */
  }
}

export function loadLastKnown(userId, sessionId) {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (!raw || raw.userId !== userId || raw.sessionId !== sessionId) return null;
    return { savedAt: raw.savedAt, session: raw.session };
  } catch {
    return null;
  }
}

export function clearLastKnown() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
