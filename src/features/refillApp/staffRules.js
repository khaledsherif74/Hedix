export const OPEN_ITEM = ['PENDING', 'TARGETED'];

export const activeItem = (session) =>
  session.items.find((i) => OPEN_ITEM.includes(i.status)) || null;

export function stageOf(session) {
  if (session.status === 'CLOSED') return 'CLOSED';
  const item = activeItem(session);
  if (!item) return 'SCAN_UNIT';
  return item.status === 'TARGETED' ? 'CONFIRM' : 'SCAN_SLOT';
}

export const emptySlotCount = (session) => session.slots.filter((s) => s.state === 'EMPTY').length;

export function progressOf(session) {
  const placed = session.summary.placed;
  const total = placed + emptySlotCount(session);
  return { placed, total, percent: total === 0 ? 0 : Math.round((placed / total) * 100) };
}

const NETWORK = new Set(['FETCH_ERROR', 'TIMEOUT_ERROR']);
export const isNetworkError = (error) => Boolean(error && NETWORK.has(error.status));

export function refusalOf(error) {
  if (isNetworkError(error)) return { kind: 'network' };
  const body = error && error.data && error.data.error;
  const reason = body && body.details && body.details.reason;
  if (reason) return { kind: 'refused', reason, message: body.message || reason };
  return { kind: 'other', message: (body && body.message) || '' };
}

const NEXT_SLOT = new Set([
  'SLOT_WRONG',
  'SLOT_OCCUPIED',
  'SLOT_NOT_AVAILABLE',
  'SLOT_TAKEN_BY_OTHER',
]);
export const suggestsNextSlot = (reason) => NEXT_SLOT.has(reason);

export const isRepeatRead = (last, text, now, windowMs = 1500) =>
  Boolean(last && last.text === text && now - last.at < windowMs);

export const cleanCode = (value) => String(value || '').trim();
