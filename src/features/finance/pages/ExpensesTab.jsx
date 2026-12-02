import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import DataTable from '../../../components/DataTable';
import Drawer from '../../../components/Drawer';
import FormField, { inputClass, pillSelectClass } from '../../../components/FormField';
import ListToolbar from '../../../components/ListToolbar';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/StatusBadge';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { useCan } from '../../../hooks/usePermission';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { formatMinor, formatPrice, toMinor } from '../../../utils/money';
import { pushToast } from '../../ui/uiSlice';
import { useCreateExpenseMutation, useListExpensesQuery, useUpdateExpenseMutation } from '../api';

export const CATEGORIES = [
  'RENT',
  'PARTNER_SHARE',
  'STAFF',
  'MAINTENANCE',
  'LOGISTICS',
  'MARKETING',
  'SOFTWARE',
  'OTHER',
];

function ExpenseForm({ market, expense, month, onDone }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [create, { isLoading: creating }] = useCreateExpenseMutation();
  const [update, { isLoading: updating }] = useUpdateExpenseMutation();
  const [v, setV] = useState(() => ({
    name: expense?.name || '',
    category: expense?.category || 'RENT',
    kind: expense?.kind || 'FIXED',
    cycleMonths: String(expense?.cycleMonths || 1),
    startMonth: expense?.startMonth || month,
    endMonth: expense?.endMonth || '',
    amount: expense ? formatMinor(expense.amountMinor, market.exponent) : '',
    payee: expense?.payee || '',
    receiptRef: expense?.receiptRef || '',
    note: expense?.note || '',
  }));
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const amountMinor = toMinor(v.amount, market.exponent);
    if (!amountMinor || BigInt(amountMinor) <= 0n) {
      setErrors({ amount: t('finance.expenses.amountRequired') });
      return;
    }
    const body = {
      name: v.name.trim(),
      category: v.category,
      kind: v.kind,
      cycleMonths: Number(v.cycleMonths),
      startMonth: v.startMonth,
      endMonth: v.endMonth || null,
      amountMinor,
      payee: v.payee,
      receiptRef: v.receiptRef,
      note: v.note,
    };
    const res = expense
      ? await update({ id: expense.id, ...body })
      : await create({ countryId: market.countryId, currencyCode: market.currencyCode, ...body });
    if (res.error) {
      const apiError = getApiError(res.error);
      setErrors(apiError.fieldErrors || {});
      dispatch(
        pushToast(
          'error',
          apiError.reason === 'MONTH_LOCKED'
            ? t('finance.locks.blocked')
            : errorMessage(t, apiError),
        ),
      );
      return;
    }
    dispatch(pushToast('success', t('finance.expenses.saved')));
    onDone();
  };

  const field = (k, label, input, extra = {}) => (
    <FormField id={`exp-${k}`} label={label} error={errors[k]} {...extra}>
      {input}
    </FormField>
  );
  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      {field(
        'name',
        t('finance.expenses.name'),
        <input id="exp-name" value={v.name} onChange={set('name')} className={inputClass} />,
        { required: true },
      )}
      {field(
        'category',
        t('finance.expenses.category'),
        <select
          id="exp-category"
          value={v.category}
          onChange={set('category')}
          className={inputClass}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {t(`finance.categories.${c}`)}
            </option>
          ))}
        </select>,
      )}
      {field(
        'kind',
        t('finance.expenses.kind'),
        <select id="exp-kind" value={v.kind} onChange={set('kind')} className={inputClass}>
          <option value="FIXED">{t('finance.kinds.FIXED')}</option>
          <option value="ONCE">{t('finance.kinds.ONCE')}</option>
        </select>,
        { hint: t(`finance.kindHints.${v.kind}`) },
      )}
      {field(
        'cycleMonths',
        v.kind === 'FIXED' ? t('finance.expenses.cycle') : t('finance.expenses.spread'),
        <input
          id="exp-cycleMonths"
          type="number"
          min="1"
          max="36"
          value={v.cycleMonths}
          onChange={set('cycleMonths')}
          className={inputClass}
        />,
      )}
      <div className="grid grid-cols-2 gap-3">
        {field(
          'startMonth',
          t('finance.expenses.start'),
          <input
            id="exp-startMonth"
            type="month"
            value={v.startMonth}
            onChange={set('startMonth')}
            className={inputClass}
          />,
        )}
        {field(
          'endMonth',
          t('finance.expenses.end'),
          <input
            id="exp-endMonth"
            type="month"
            value={v.endMonth}
            onChange={set('endMonth')}
            className={inputClass}
          />,
        )}
      </div>
      {field(
        'amount',
        `${t('finance.expenses.amount')} (${market.currencyCode})`,
        <input
          id="exp-amount"
          dir="ltr"
          inputMode="decimal"
          value={v.amount}
          onChange={set('amount')}
          className={inputClass}
        />,
        { required: true },
      )}
      {field(
        'payee',
        t('finance.expenses.payee'),
        <input id="exp-payee" value={v.payee} onChange={set('payee')} className={inputClass} />,
      )}
      {field(
        'receiptRef',
        t('finance.expenses.receipt'),
        <input
          id="exp-receiptRef"
          value={v.receiptRef}
          onChange={set('receiptRef')}
          className={inputClass}
        />,
      )}
      {field(
        'note',
        t('finance.expenses.note'),
        <textarea
          id="exp-note"
          rows={2}
          value={v.note}
          onChange={set('note')}
          className={inputClass}
        />,
      )}
      <Button type="submit" loading={creating || updating}>
        {t('common.save')}
      </Button>
    </form>
  );
}

export default function ExpensesTab({ market, month }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const canWrite = useCan('finance:write');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput.trim());
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('CONFIRMED');
  const [onlyMonth, setOnlyMonth] = useState(true);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // null | 'new' | expense
  const [update] = useUpdateExpenseMutation();
  const { data, error, isLoading, isFetching, refetch } = useListExpensesQuery({
    countryId: market.countryId,
    currencyCode: market.currencyCode,
    page,
    pageSize: 25,
    ...(search ? { search } : {}),
    ...(category ? { category } : {}),
    ...(status ? { status } : {}),
    ...(onlyMonth ? { month } : {}),
  });
  const money = (v) =>
    v === null || v === undefined ? '—' : formatPrice(v, market.exponent, market.currencyCode);

  const cancel = async (e) => {
    const res = await update({ id: e.id, status: 'CANCELLED' });
    if (res.error) {
      const apiError = getApiError(res.error);
      dispatch(
        pushToast(
          'error',
          apiError.reason === 'MONTH_LOCKED'
            ? t('finance.locks.blocked')
            : errorMessage(t, apiError),
        ),
      );
    }
  };

  const columns = [
    {
      key: 'name',
      header: t('finance.expenses.name'),
      render: (e) => (
        <div>
          <p className="font-medium">{e.name}</p>
          {e.payee && <p className="text-xs text-subtle">{e.payee}</p>}
        </div>
      ),
    },
    {
      key: 'category',
      header: t('finance.expenses.category'),
      render: (e) => t(`finance.categories.${e.category}`),
    },
    {
      key: 'kind',
      header: t('finance.expenses.kind'),
      render: (e) =>
        e.kind === 'FIXED'
          ? t('finance.expenses.every', { count: e.cycleMonths })
          : t('finance.expenses.onceOver', { count: e.cycleMonths }),
    },
    {
      key: 'period',
      header: t('finance.expenses.period'),
      render: (e) => (
        <span className="ltr-text font-mono text-xs">{`${e.startMonth} → ${e.endMonth || '…'}`}</span>
      ),
    },
    {
      key: 'amount',
      header: t('finance.expenses.amount'),
      render: (e) => <span className="ltr-text font-mono">{money(e.amountMinor)}</span>,
    },
    ...(onlyMonth
      ? [
          {
            key: 'share',
            header: t('finance.expenses.share', { month }),
            render: (e) => (
              <span className="ltr-text font-mono font-semibold">{money(e.monthShareMinor)}</span>
            ),
          },
        ]
      : []),
    {
      key: 'status',
      header: t('finance.expenses.status'),
      render: (e) => (
        <StatusBadge tone={e.status === 'CONFIRMED' ? 'success' : 'neutral'}>
          {t(`finance.statuses.${e.status}`)}
        </StatusBadge>
      ),
    },
    ...(canWrite
      ? [
          {
            key: 'actions',
            header: '',
            render: (e) =>
              e.status === 'CONFIRMED' && (
                <button
                  type="button"
                  className="text-xs font-semibold text-danger hover:underline"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    cancel(e);
                  }}
                >
                  {t('finance.expenses.cancel')}
                </button>
              ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-4">
      <ListToolbar
        search={searchInput}
        onSearch={(v) => {
          setSearchInput(v);
          setPage(1);
        }}
        placeholder={t('finance.expenses.search')}
      >
        <select
          aria-label={t('finance.expenses.category')}
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={pillSelectClass}
        >
          <option value="">{t('finance.expenses.allCategories')}</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {t(`finance.categories.${c}`)}
            </option>
          ))}
        </select>
        <select
          aria-label={t('finance.expenses.status')}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={pillSelectClass}
        >
          <option value="">{t('common.all')}</option>
          <option value="CONFIRMED">{t('finance.statuses.CONFIRMED')}</option>
          <option value="CANCELLED">{t('finance.statuses.CANCELLED')}</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={onlyMonth}
            onChange={(e) => setOnlyMonth(e.target.checked)}
          />
          {t('finance.expenses.onlyMonth', { month })}
        </label>
        {canWrite && <Button onClick={() => setEditing('new')}>{t('finance.expenses.new')}</Button>}
      </ListToolbar>
      <DataTable
        columns={columns}
        rows={data ? data.items : []}
        loading={isLoading || isFetching}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        onRowClick={canWrite ? (e) => setEditing(e) : undefined}
        emptyTitle={t('finance.expenses.empty')}
      />
      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onChange={setPage}
        />
      )}
      <Drawer
        open={Boolean(editing)}
        title={editing === 'new' ? t('finance.expenses.new') : t('finance.expenses.edit')}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <ExpenseForm
            market={market}
            month={month}
            expense={editing === 'new' ? null : editing}
            onDone={() => setEditing(null)}
          />
        )}
      </Drawer>
    </div>
  );
}
