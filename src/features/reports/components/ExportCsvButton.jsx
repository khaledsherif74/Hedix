import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import Can from '../../../components/Can';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { pushToast } from '../../ui/uiSlice';
import { useExportCsvMutation } from '../api';

function save(text, filename) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ExportCsvButton({ path, params, name, permission = 'reports:export' }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [exportCsv, { isLoading }] = useExportCsvMutation();

  const onClick = async () => {
    try {
      const text = await exportCsv({ path, params }).unwrap();
      save(text, `hedix-${name}-${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (err) {
      const apiError = getApiError(err);
      const message =
        apiError && apiError.reason === 'EXPORT_TOO_LARGE'
          ? t('reports.export.tooLarge')
          : errorMessage(t, apiError);
      dispatch(pushToast('error', message));
    }
  };

  return (
    <Can permission={permission}>
      <Button variant="secondary" loading={isLoading} onClick={onClick}>
        {t('reports.export.button')}
      </Button>
    </Can>
  );
}
