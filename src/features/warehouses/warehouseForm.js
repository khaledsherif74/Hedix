const CODE = /^[A-Za-z0-9][A-Za-z0-9-]{1,31}$/;

export const emptyWarehouse = { countryId: '', code: '', name: '', address: '', isActive: true };

export const warehouseToValues = (w) => ({
  countryId: w.countryId,
  code: w.code,
  name: w.name,
  address: w.address || '',
  isActive: w.isActive,
});

export function validateWarehouse(values, { isNew }) {
  const errors = {};
  if (isNew && !CODE.test(values.code.trim())) errors.code = 'warehouses.errors.codeFormat';
  if (isNew && !values.countryId) errors.countryId = 'warehouses.errors.countryRequired';
  if (!values.name.trim()) errors.name = 'warehouses.errors.nameRequired';
  return errors;
}

export function toWarehousePayload(values, { isNew }) {
  const address = values.address.trim() || null;
  if (isNew)
    return {
      countryId: values.countryId,
      code: values.code.trim().toUpperCase(),
      name: values.name.trim(),
      address,
    };
  return { name: values.name.trim(), address, isActive: values.isActive };
}
