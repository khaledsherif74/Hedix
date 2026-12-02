import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { getApiError, errorMessage } from '../../utils/apiError';
import { pushToast } from '../ui/uiSlice';

export function useRun() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  return async (pending, successKey) => {
    const result = await pending;
    if (result.error) {
      const apiError = getApiError(result.error);
      dispatch(
        pushToast(
          'error',
          apiError.code === 'CONFLICT' && apiError.message
            ? apiError.message
            : errorMessage(t, apiError),
        ),
      );
      return null;
    }
    if (successKey) dispatch(pushToast('success', t(successKey)));
    return result.data === undefined ? {} : result.data;
  };
}
