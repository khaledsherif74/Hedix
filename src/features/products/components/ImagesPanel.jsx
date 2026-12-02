import { useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Star, Trash2, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import ConfirmDialog from '../../../components/ConfirmDialog';
import { pillSelectClass } from '../../../components/FormField';
import { pushToast } from '../../ui/uiSlice';
import { getApiError, errorMessage } from '../../../utils/apiError';
import { useRemoveImageMutation, useUpdateImageMutation, useUploadImageMutation } from '../api';
import { attributesLabel, validateImageFile } from '../productForm';

export default function ImagesPanel({ product, productName, canWrite }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const fileRef = useRef(null);
  const [variantId, setVariantId] = useState('');
  const [makePrimary, setMakePrimary] = useState(false);
  const [error, setError] = useState('');
  const [toRemove, setToRemove] = useState(null);
  const [uploadImage, uploadState] = useUploadImageMutation();
  const [updateImage] = useUpdateImageMutation();
  const [removeImage, removeState] = useRemoveImageMutation();

  const toast = (type, message) => dispatch(pushToast(type, message));
  const fail = (result) => toast('error', errorMessage(t, getApiError(result.error)));

  const onUpload = async () => {
    const file = fileRef.current && fileRef.current.files[0];
    const key = validateImageFile(file);
    setError(key ? t(key) : '');
    if (key) return;
    const formData = new FormData();
    formData.append('file', file);
    if (variantId) formData.append('variantId', variantId);
    if (makePrimary) formData.append('isPrimary', 'true');
    const result = await uploadImage({ id: product.id, formData });
    if (result.error) return fail(result);
    fileRef.current.value = '';
    setMakePrimary(false);
    return toast('success', t('products.toasts.imageAdded'));
  };

  const setPrimary = async (image) => {
    const result = await updateImage({ id: product.id, imageId: image.id, isPrimary: true });
    return result.error ? fail(result) : toast('success', t('products.toasts.imageUpdated'));
  };

  const confirmRemove = async () => {
    const result = await removeImage({ id: product.id, imageId: toRemove.id });
    setToRemove(null);
    return result.error ? fail(result) : toast('success', t('products.toasts.imageRemoved'));
  };

  return (
    <div className="space-y-4">
      {product.images.length === 0 ? (
        <p className="text-sm text-subtle">{t('products.images.empty')}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {product.images.map((image) => (
            <li
              key={image.id}
              className="overflow-hidden rounded-lg border border-line/60 bg-surface shadow-card"
            >
              <img
                src={image.url}
                alt={productName}
                loading="lazy"
                className="aspect-square w-full bg-canvas object-cover"
              />
              <div className="flex items-center justify-between gap-1 p-2">
                {image.isPrimary ? (
                  <span className="flex items-center gap-1 text-xs font-medium text-ok">
                    <Star size={14} aria-hidden="true" />
                    {t('products.images.primary')}
                  </span>
                ) : canWrite ? (
                  <button
                    type="button"
                    onClick={() => setPrimary(image)}
                    className="text-xs text-brand hover:underline"
                  >
                    {t('products.images.makePrimary')}
                  </button>
                ) : (
                  <span />
                )}
                {canWrite && (
                  <button
                    type="button"
                    onClick={() => setToRemove(image)}
                    aria-label={t('products.images.remove')}
                    className="rounded p-1 text-subtle hover:bg-canvas hover:text-danger"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {canWrite && (
        <div className="space-y-3 rounded-lg border border-dashed border-line p-4">
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label={t('products.images.choose')}
            className="block w-full text-sm text-ink file:me-3 file:rounded-md file:border file:border-line file:bg-surface file:px-3 file:py-1.5 file:text-sm"
          />
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label={t('products.images.assignVariant')}
              value={variantId}
              onChange={(e) => setVariantId(e.target.value)}
              className={pillSelectClass}
            >
              <option value="">{t('products.images.allVariants')}</option>
              {product.variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.sku} {attributesLabel(v.attributes)}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={makePrimary}
                onChange={(e) => setMakePrimary(e.target.checked)}
              />
              {t('products.images.setPrimary')}
            </label>
            <Button loading={uploadState.isLoading} onClick={onUpload}>
              <Upload size={16} aria-hidden="true" />
              {t('products.images.upload')}
            </Button>
          </div>
          <p className="text-xs text-subtle">{t('products.images.hint')}</p>
          {error && (
            <p role="alert" className="text-xs text-danger">
              {error}
            </p>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toRemove)}
        title={t('products.images.removeTitle')}
        message={t('products.images.removeMessage')}
        confirmLabel={t('products.images.remove')}
        loading={removeState.isLoading}
        onConfirm={confirmRemove}
        onCancel={() => setToRemove(null)}
      />
    </div>
  );
}
