const CODE = /^[A-Za-z0-9][A-Za-z0-9-]{1,31}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const emptyPartner = {
  code: '',
  name: '',
  countryId: '',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
  isActive: true,
};

export const partnerToValues = (p) => ({
  code: p.code,
  name: p.name,
  countryId: p.countryId,
  contactName: p.contactName || '',
  contactEmail: p.contactEmail || '',
  contactPhone: p.contactPhone || '',
  isActive: p.isActive,
});

export function validatePartner(values, { isNew }) {
  const errors = {};
  if (isNew && !CODE.test(values.code.trim())) errors.code = 'partners.errors.codeFormat';
  if (!values.name.trim()) errors.name = 'partners.errors.nameRequired';
  if (isNew && !values.countryId) errors.countryId = 'partners.errors.countryRequired';
  if (values.contactEmail.trim() && !EMAIL.test(values.contactEmail.trim())) {
    errors.contactEmail = 'partners.errors.emailFormat';
  }
  return errors;
}

const orNull = (s) => (s.trim() ? s.trim() : null);

export function toPartnerPayload(values, { isNew }) {
  const contact = {
    contactName: orNull(values.contactName),
    contactEmail: orNull(values.contactEmail),
    contactPhone: orNull(values.contactPhone),
  };
  if (isNew) {
    return {
      code: values.code.trim().toUpperCase(),
      name: values.name.trim(),
      countryId: values.countryId,
      ...contact,
    };
  }
  return { name: values.name.trim(), isActive: values.isActive, ...contact };
}
