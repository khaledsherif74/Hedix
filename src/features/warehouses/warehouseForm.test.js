import { describe, expect, it } from 'vitest';
import {
  emptyWarehouse,
  toWarehousePayload,
  validateWarehouse,
  warehouseToValues,
} from './warehouseForm';

const valid = { ...emptyWarehouse, countryId: 'c1', code: 'eg-main', name: 'Cairo main' };

describe('warehouse form', () => {
  it('validates code format, country and name on create', () => {
    expect(validateWarehouse(valid, { isNew: true })).toEqual({});
    expect(Object.keys(validateWarehouse(emptyWarehouse, { isNew: true })).sort()).toEqual([
      'code',
      'countryId',
      'name',
    ]);
    expect(validateWarehouse({ ...valid, code: 'a' }, { isNew: true }).code).toBeDefined();
    expect(validateWarehouse({ ...valid, code: 'bad code!' }, { isNew: true }).code).toBeDefined();
  });
  it('does not require code or country when editing', () => {
    expect(validateWarehouse({ ...emptyWarehouse, name: 'X' }, { isNew: false })).toEqual({});
  });
  it('create payload upper-cases the code and nulls a blank address', () => {
    expect(toWarehousePayload({ ...valid, address: '  ' }, { isNew: true })).toEqual({
      countryId: 'c1',
      code: 'EG-MAIN',
      name: 'Cairo main',
      address: null,
    });
  });
  it('update payload never contains code or country', () => {
    const body = toWarehousePayload(
      { ...valid, isActive: false, address: 'Nasr City' },
      { isNew: false },
    );
    expect(body).toEqual({ name: 'Cairo main', address: 'Nasr City', isActive: false });
  });
  it('maps null API fields to empty strings', () => {
    expect(
      warehouseToValues({ countryId: 'c', code: 'A1', name: 'N', address: null, isActive: true })
        .address,
    ).toBe('');
  });
});
