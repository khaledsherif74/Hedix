import { isValidTimeZone } from '../../utils/timezone';

const CODE = /^[A-Za-z0-9][A-Za-z0-9-]{1,31}$/;

export const SUGGESTED_TIMEZONES = ['Africa/Cairo', 'Europe/Istanbul', 'Asia/Beirut'];

export const emptyLocation = {
  code: '',
  name: '',
  countryId: '',
  partnerId: '',
  address: '',
  city: '',
  timezone: '',
  isActive: true,
};

export const locationToValues = (l) => ({
  code: l.code,
  name: l.name,
  countryId: l.countryId,
  partnerId: l.partnerId || '',
  address: l.address || '',
  city: l.city || '',
  timezone: l.timezone,
  isActive: l.isActive,
});

export function validateLocation(values, { isNew }) {
  const errors = {};
  if (isNew && !CODE.test(values.code.trim())) errors.code = 'locations.errors.codeFormat';
  if (!values.name.trim()) errors.name = 'locations.errors.nameRequired';
  if (isNew && !values.countryId) errors.countryId = 'locations.errors.countryRequired';
  if (!isValidTimeZone(values.timezone.trim()))
    errors.timezone = 'locations.errors.timezoneInvalid';
  return errors;
}

const orNull = (s) => (s.trim() ? s.trim() : null);

export function toLocationPayload(values, { isNew }) {
  const common = {
    name: values.name.trim(),
    partnerId: values.partnerId || null,
    address: orNull(values.address),
    city: orNull(values.city),
    timezone: values.timezone.trim(),
  };
  if (isNew)
    return { code: values.code.trim().toUpperCase(), countryId: values.countryId, ...common };
  return { ...common, isActive: values.isActive };
}

export const partnersForCountry = (partners, countryId) =>
  partners.filter((p) => p.countryId === countryId);
