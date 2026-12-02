import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import FormField, { inputClass } from '../../../components/FormField';
import PageHeader from '../../../components/PageHeader';
import SelectField from '../../../components/SelectField';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { localized } from '../../../utils/localized';
import { useListProductsQuery } from '../../products/api';
import { attributesLabel } from '../../products/productForm';
import { pushToast } from '../../ui/uiSlice';
import { useWarehouseOptions } from '../../warehouses/hooks';
import { useReceiveStockMutation } from '../api';
import { emptyReceipt, qrSheetHref, toReceiptPayload, validateReceipt } from '../inventoryForm';

const translateErrors = (t, errors) =>
  Object.fromEntries(Object.entries(errors).map(([k, v]) => [k, t(v)]));

export default function ReceivePage() {
  const { t, i18n } = useTranslation();
  const dispatch = useDispatch();
  const warehouses = useWarehouseOptions({ onlyActive: true });
  const [values, setValues] = useState(emptyReceipt);
  const [picked, setPicked] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const q = useDebouncedValue(searchInput.trim());
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const products = useListProductsQuery(
    { page: 1, pageSize: 8, ...(q ? { q } : {}) },
    { skip: !q },
  );
  const [receiveStock, { isLoading }] = useReceiveStockMutation();

  const onSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validateReceipt(values);
    setErrors(translateErrors(t, clientErrors));
    if (Object.keys(clientErrors).length > 0) return;
    const response = await receiveStock(toReceiptPayload(values));
    if (response.error) {
      const apiError = getApiError(response.error);
      setErrors(apiError.fieldErrors);
      dispatch(
        pushToast(
          'error',
          apiError.code === 'CONFLICT' && apiError.message
            ? apiError.message
            : errorMessage(t, apiError),
        ),
      );
      return;
    }
    setResult(response.data);
    dispatch(
      pushToast('success', t('inventory.toasts.received', { count: response.data.quantity })),
    );
  };

  const reset = () => {
    setResult(null);
    setValues(emptyReceipt);
    setPicked(null);
    setSearchInput('');
  };

  if (result) {
    return (
      <div className="space-y-4">
        <PageHeader title={t('inventory.receive.doneTitle')} />
        <div className="space-y-3 rounded-lg border border-line/60 bg-surface p-5 shadow-card">
          <p className="text-sm text-ink">
            {t('inventory.toasts.received', { count: result.quantity })}
          </p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-subtle">{t('inventory.units.batch')}</dt>
            <dd className="ltr-text font-mono text-xs">{result.batchRef}</dd>
            <dt className="text-subtle">{t('inventory.receive.first')}</dt>
            <dd className="ltr-text font-mono text-xs">{result.firstCode}</dd>
            <dt className="text-subtle">{t('inventory.receive.last')}</dt>
            <dd className="ltr-text font-mono text-xs">{result.lastCode}</dd>
          </dl>
          <div className="flex flex-wrap gap-2">
            <Link
              to={qrSheetHref({ batchRef: result.batchRef })}
              className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3 py-2 text-sm font-medium text-brand-ink hover:opacity-90"
            >
              <Printer size={16} aria-hidden="true" />
              {t('inventory.receive.openSheet')}
            </Link>
            <Button variant="secondary" onClick={reset}>
              {t('inventory.receive.again')}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader title={t('inventory.receive.title')} subtitle={t('inventory.receive.subtitle')} />
      <form
        onSubmit={onSubmit}
        noValidate
        className="max-w-xl space-y-4 rounded-lg border border-line/60 bg-surface p-5 shadow-card"
      >
        <SelectField
          id="rc-warehouse"
          label={t('inventory.units.warehouse')}
          value={values.warehouseId}
          onChange={(v) => setValues((s) => ({ ...s, warehouseId: v }))}
          options={warehouses.options}
          placeholder={t('common.select')}
          error={errors.warehouseId}
          required
        />

        <FormField
          id="rc-product"
          label={t('inventory.receive.product')}
          error={errors.variantId}
          required
        >
          {picked ? (
            <div className="flex items-center justify-between gap-3 rounded-md border border-line px-3 py-2 text-sm text-ink">
              <span>{picked.label}</span>
              <button
                type="button"
                onClick={() => {
                  setPicked(null);
                  setValues((s) => ({ ...s, variantId: '' }));
                }}
                className="text-brand hover:underline"
              >
                {t('inventory.receive.change')}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <input
                id="rc-product"
                type="search"
                placeholder={t('inventory.receive.searchProduct')}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-invalid={Boolean(errors.variantId)}
                className={inputClass}
              />
              {products.data && (
                <ul className="divide-y divide-line rounded-md border border-line">
                  {products.data.items.flatMap((p) =>
                    p.variants
                      .filter((v) => v.isActive)
                      .map((v) => (
                        <li key={v.id}>
                          <button
                            type="button"
                            className="w-full px-3 py-2 text-start text-sm hover:bg-canvas focus:bg-canvas focus:outline-none"
                            onClick={() => {
                              setPicked({
                                id: v.id,
                                label: `${localized(p.translations, i18n.language)} · ${v.sku} ${attributesLabel(v.attributes)}`,
                              });
                              setValues((s) => ({ ...s, variantId: v.id }));
                            }}
                          >
                            {localized(p.translations, i18n.language)}
                            <span className="ltr-text ms-2 font-mono text-xs text-subtle">
                              {v.sku}
                            </span>
                            <span className="ms-2 text-xs text-subtle">
                              {attributesLabel(v.attributes)}
                            </span>
                          </button>
                        </li>
                      )),
                  )}
                </ul>
              )}
            </div>
          )}
        </FormField>

        <FormField
          id="rc-qty"
          label={t('inventory.receive.quantity')}
          error={errors.quantity}
          required
        >
          <input
            id="rc-qty"
            type="number"
            min={1}
            max={500}
            dir="ltr"
            value={values.quantity}
            onChange={(e) => setValues((s) => ({ ...s, quantity: e.target.value }))}
            aria-invalid={Boolean(errors.quantity)}
            className={`${inputClass} w-32`}
          />
        </FormField>
        <FormField
          id="rc-batch"
          label={t('inventory.receive.batchRef')}
          error={errors.batchRef}
          hint={t('inventory.receive.batchHint')}
        >
          <input
            id="rc-batch"
            dir="ltr"
            maxLength={40}
            value={values.batchRef}
            onChange={(e) => setValues((s) => ({ ...s, batchRef: e.target.value }))}
            aria-invalid={Boolean(errors.batchRef)}
            className={inputClass}
          />
        </FormField>
        <Button type="submit" loading={isLoading}>
          {t('inventory.receive.submit')}
        </Button>
      </form>
    </div>
  );
}
