import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Button from '../../../components/Button';
import FormField, { inputClass } from '../../../components/FormField';
import LanguageChoice from '../../../components/LanguageChoice';
import PageHeader from '../../../components/PageHeader';
import { errorMessage, getApiError } from '../../../utils/apiError';
import { useChangePasswordMutation, useUpdateMeMutation } from '../../auth/authApi';
import { selectUser } from '../../auth/authSlice';
import { pushToast } from '../../ui/uiSlice';

const panel = 'rounded-lg border border-line/60 bg-surface p-5 shadow-card';

function DetailsPanel({ user }) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [fullName, setFullName] = useState(user.fullName);
  const [error, setError] = useState('');
  const [updateMe, { isLoading }] = useUpdateMeMutation();
  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const res = await updateMe({ fullName: fullName.trim() });
    if (res.error) return setError(errorMessage(t, getApiError(res.error)));
    return dispatch(pushToast('success', t('profile.saved')));
  };
  return (
    <form onSubmit={submit} className={panel} aria-labelledby="profile-details">
      <h2 id="profile-details" className="mb-3 text-sm font-bold text-ink">
        {t('profile.details')}
      </h2>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <FormField id="profile-name" label={t('profile.fullName')} error={error} required>
            <input
              id="profile-name"
              value={fullName}
              maxLength={120}
              required
              autoComplete="name"
              onChange={(e) => setFullName(e.target.value)}
              className={inputClass}
            />
          </FormField>
        </div>
        <Button
          type="submit"
          loading={isLoading}
          disabled={!fullName.trim() || fullName.trim() === user.fullName}
        >
          {t('profile.save')}
        </Button>
      </div>
    </form>
  );
}

function PasswordPanel() {
  const { t } = useTranslation();
  const [values, setValues] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');
  const [changePassword, { isLoading }] = useChangePasswordMutation();
  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (values.newPassword !== values.confirm) return setError(t('profile.passwordMismatch'));
    const res = await changePassword({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
    });
    // on success the session ends and the app goes to the sign-in page
    if (res.error) return setError(errorMessage(t, getApiError(res.error)));
    return null;
  };
  const field = (name, label, autoComplete) => (
    <FormField id={'pw-' + name} label={label} required>
      <input
        id={'pw-' + name}
        name={name}
        type="password"
        required
        autoComplete={autoComplete}
        value={values[name]}
        onChange={onChange}
        className={inputClass}
      />
    </FormField>
  );
  return (
    <form onSubmit={submit} className={panel} aria-labelledby="profile-password">
      <h2 id="profile-password" className="text-sm font-bold text-ink">
        {t('profile.password')}
      </h2>
      <p className="mb-3 mt-1 text-xs text-subtle">{t('profile.passwordHint')}</p>
      {error && (
        <p role="alert" className="mb-3 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="grid gap-3">
        {field('currentPassword', t('profile.currentPassword'), 'current-password')}
        {field('newPassword', t('profile.newPassword'), 'new-password')}
        {field('confirm', t('profile.confirmPassword'), 'new-password')}
      </div>
      <Button
        type="submit"
        className="mt-4"
        loading={isLoading}
        disabled={!values.currentPassword || !values.newPassword || !values.confirm}
      >
        {t('profile.changePassword')}
      </Button>
    </form>
  );
}

// Phase 10e: the staff member's own page; the language choice moved here from the top bar.
export default function ProfilePage() {
  const { t } = useTranslation();
  const user = useSelector(selectUser);
  if (!user) return null;
  return (
    <div className="max-w-2xl space-y-4">
      <PageHeader title={t('profile.title')} subtitle={t('profile.subtitle')} />
      <section className={panel} aria-labelledby="profile-me">
        <h2 id="profile-me" className="text-sm font-bold text-ink">
          {user.fullName}
        </h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-subtle">{t('profile.email')}</dt>
            <dd className="ltr-text text-ink">{user.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">{t('profile.role')}</dt>
            <dd className="text-ink">{user.role.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">{t('profile.access')}</dt>
            <dd className="text-ink">
              {user.isGlobal
                ? t('overview.global')
                : t('overview.scoped', { count: user.scopes.length })}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-subtle">{t('profile.permissions')}</dt>
            <dd className="text-ink">{user.permissions.length}</dd>
          </div>
        </dl>
      </section>
      <DetailsPanel user={user} />
      <PasswordPanel />
      <section className={panel} aria-labelledby="profile-lang">
        <h2 id="profile-lang" className="mb-3 text-sm font-bold text-ink">
          {t('profile.language')}
        </h2>
        <LanguageChoice labelledBy="profile-lang" />
      </section>
    </div>
  );
}
