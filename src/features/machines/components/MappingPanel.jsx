import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import DataTable from '../../../components/DataTable';
import EmptyState from '../../../components/EmptyState';
import FormField, { inputClass } from '../../../components/FormField';
import Pagination from '../../../components/Pagination';
import StatusBadge from '../../../components/StatusBadge';
import { formatDateTime } from '../../../utils/format';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { pushToast } from '../../ui/uiSlice';
import { useGetMappingHistoryQuery, useSetMappingMutation } from '../api';
import { validateReason } from '../machineForm';
import {
  mappingChanged,
  mappingRowsFromMachine,
  problemMessages,
  toMappingPayload,
  validateMappingRows,
} from '../machineRules';
import Section from './Section';

function History({ machine }) {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(1);
  const { data, error, isLoading, refetch } = useGetMappingHistoryQuery({
    id: machine.id,
    page,
    pageSize: 10,
  });
  const columns = [
    {
      key: 'slot',
      header: t('machines.mapping.slot'),
      render: (r) => <span className="ltr-text font-mono text-xs">{r.slotCode}</span>,
    },
    {
      key: 'output',
      header: t('machines.mapping.output'),
      render: (r) => (
        <span className="ltr-text font-mono text-xs">
          {r.deviceCode} / {r.outputChannel}
        </span>
      ),
    },
    {
      key: 'from',
      header: t('machines.mapping.from'),
      render: (r) => formatDateTime(r.activeFrom, i18n.language),
    },
    {
      key: 'to',
      header: t('machines.mapping.to'),
      render: (r) =>
        r.isCurrent ? (
          <StatusBadge tone="success">{t('machines.mapping.current')}</StatusBadge>
        ) : (
          formatDateTime(r.activeTo, i18n.language)
        ),
    },
    { key: 'reason', header: t('machines.reason.label'), render: (r) => r.reason || '' },
  ];
  return (
    <div className="space-y-3">
      <DataTable
        columns={columns}
        rows={data ? data.items : []}
        loading={isLoading}
        error={error ? errorMessage(t, getApiError(error)) : ''}
        onRetry={refetch}
        emptyTitle={t('machines.mapping.historyEmpty')}
      />
      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onChange={setPage}
        />
      )}
    </div>
  );
}

function Editor({ machine, canEdit }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [rows, setRows] = useState(() => mappingRowsFromMachine(machine));
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [problems, setProblems] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [setMapping, { isLoading }] = useSetMappingMutation();

  const rowErrors = validateMappingRows(rows);
  const dirty = mappingChanged(rows, machine);
  const devices = machine.devices.filter((d) => d.isActive);
  const patch = (slotId, change) =>
    setRows((list) => list.map((r) => (r.slotId === slotId ? { ...r, ...change } : r)));

  const save = async (e) => {
    e.preventDefault();
    const key = validateReason(reason);
    setReasonError(key ? t(key) : '');
    if (key || Object.keys(rowErrors).length > 0) return;
    const result = await setMapping({
      id: machine.id,
      reason: reason.trim(),
      mappings: toMappingPayload(rows),
    });
    if (result.error) {
      const body = result.error.data && result.error.data.error;
      const list = problemMessages(body, machine);
      setProblems(list.length > 0 ? list : [errorMessage(t, getApiError(result.error))]);
      return;
    }
    setProblems([]);
    setReason('');
    dispatch(
      pushToast(
        'success',
        t(
          result.data.changed ? 'machines.toasts.mappingSaved' : 'machines.toasts.mappingUnchanged',
        ),
      ),
    );
  };

  return (
    <Section
      title={t('machines.mapping.title')}
      action={
        <Button variant="ghost" onClick={() => setShowHistory((v) => !v)}>
          {showHistory ? t('machines.mapping.hideHistory') : t('machines.mapping.showHistory')}
        </Button>
      }
    >
      <p className="text-sm text-subtle">{t('machines.mapping.help')}</p>
      {machine.slots.length === 0 ? (
        <EmptyState title={t('machines.mapping.noSlots')} />
      ) : (
        <form onSubmit={save} noValidate className="space-y-3">
          <div className="overflow-x-auto rounded-md border border-line">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas text-xs uppercase tracking-wide text-subtle">
                  <th className="px-3 py-2 text-start font-medium">{t('machines.mapping.slot')}</th>
                  <th className="px-3 py-2 text-start font-medium">
                    {t('machines.mapping.device')}
                  </th>
                  <th className="px-3 py-2 text-start font-medium">
                    {t('machines.mapping.output')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.slotId} className="border-b border-line align-top last:border-0">
                    <td className="ltr-text px-3 py-2 font-mono text-xs">
                      {r.slotCode}
                      {r.slotStatus === 'DISABLED' && (
                        <span className="ms-2 text-subtle">
                          ({t('machines.slotStatus.DISABLED')})
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <select
                        aria-label={`${t('machines.mapping.device')} ${r.slotCode}`}
                        disabled={!canEdit}
                        value={r.deviceId}
                        onChange={(e) => patch(r.slotId, { deviceId: e.target.value })}
                        className={`${inputClass} min-w-32`}
                      >
                        <option value="">{t('machines.mapping.none')}</option>
                        {devices.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.code}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        aria-label={`${t('machines.mapping.output')} ${r.slotCode}`}
                        dir="ltr"
                        disabled={!canEdit}
                        value={r.outputChannel}
                        onChange={(e) =>
                          patch(r.slotId, { outputChannel: e.target.value.toUpperCase() })
                        }
                        placeholder="OUT-01"
                        aria-invalid={Boolean(rowErrors[r.slotId])}
                        className={`${inputClass} min-w-28`}
                      />
                      {rowErrors[r.slotId] && (
                        <p role="alert" className="mt-1 text-xs text-danger">
                          {t(rowErrors[r.slotId])}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {canEdit && (
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-64 flex-1">
                <FormField
                  id="mapping-reason"
                  label={t('machines.reason.label')}
                  error={reasonError}
                  required
                >
                  <input
                    id="mapping-reason"
                    maxLength={255}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    aria-invalid={Boolean(reasonError)}
                    className={inputClass}
                  />
                </FormField>
              </div>
              <Button type="submit" loading={isLoading} disabled={!dirty}>
                {t('machines.mapping.save')}
              </Button>
            </div>
          )}
          {problems.length > 0 && (
            <ul role="alert" className="list-disc space-y-1 ps-5 text-sm text-danger">
              {problems.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          )}
        </form>
      )}
      {showHistory && <History machine={machine} />}
    </Section>
  );
}

export default function MappingPanel({ machine, canEdit }) {
  const signature = JSON.stringify(mappingRowsFromMachine(machine));
  return <Editor key={signature} machine={machine} canEdit={canEdit} />;
}
