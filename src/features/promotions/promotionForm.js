import { formatMinor, toMinor } from '../../utils/money';

export const emptyPromotion = {
  name: '',
  kind: 'AUTOMATIC',
  code: '',
  countryId: '',
  type: 'PERCENT',
  percent: '',
  amount: '',
  startsAt: '',
  endsAt: '',
  maxUses: '',
  oncePerCustomer: false,
  isActive: true,
  productIds: [],
  machineIds: [],
};

const pad = (n) => String(n).padStart(2, '0');
const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const toIso = (local) => (local ? new Date(local).toISOString() : null);

export function promotionToValues(p, exponent) {
  return {
    name: p.name,
    kind: p.kind,
    code: p.code || '',
    countryId: p.countryId,
    type: p.type,
    percent: p.percent ? String(p.percent) : '',
    amount: p.amountMinor ? formatMinor(p.amountMinor, exponent) : '',
    startsAt: toLocalInput(p.startsAt),
    endsAt: toLocalInput(p.endsAt),
    maxUses: p.maxUses ? String(p.maxUses) : '',
    oncePerCustomer: p.oncePerCustomer,
    isActive: p.isActive,
    productIds: p.products.map((x) => x.id),
    machineIds: p.machines.map((x) => x.id),
  };
}

export function validatePromotion(v, exponent) {
  const e = {};
  if (!v.name.trim()) e.name = 'promotions.errors.nameRequired';
  if (!v.countryId) e.countryId = 'promotions.errors.countryRequired';
  if (v.kind === 'CODE' && !/^[A-Z0-9-]{3,32}$/.test(v.code.trim().toUpperCase()))
    e.code = 'promotions.errors.code';
  if (v.type === 'PERCENT') {
    const n = Number(v.percent);
    if (!Number.isInteger(n) || n < 1 || n > 100) e.percent = 'promotions.errors.percent';
  } else {
    const minor = toMinor(v.amount, exponent);
    if (!minor || BigInt(minor) <= 0n) e.amount = 'promotions.errors.amount';
  }
  if (v.startsAt && v.endsAt && new Date(v.endsAt) <= new Date(v.startsAt))
    e.endsAt = 'promotions.errors.dates';
  if (v.kind === 'CODE' && v.maxUses !== '') {
    const n = Number(v.maxUses);
    if (!Number.isInteger(n) || n < 1) e.maxUses = 'promotions.errors.maxUses';
  }
  return e;
}

export function toPromotionPayload(v, exponent, { editing = false } = {}) {
  const body = {
    name: v.name.trim(),
    type: v.type,
    ...(v.type === 'PERCENT'
      ? { percent: Number(v.percent) }
      : { amountMinor: toMinor(v.amount, exponent) }),
    startsAt: toIso(v.startsAt),
    endsAt: toIso(v.endsAt),
    isActive: v.isActive,
    productIds: v.productIds,
    machineIds: v.machineIds,
  };
  if (v.kind === 'CODE') {
    body.code = v.code.trim().toUpperCase();
    body.maxUses = v.maxUses === '' ? null : Number(v.maxUses);
    body.oncePerCustomer = v.oncePerCustomer;
  }
  if (!editing) {
    body.kind = v.kind;
    body.countryId = v.countryId;
  }
  return body;
}
