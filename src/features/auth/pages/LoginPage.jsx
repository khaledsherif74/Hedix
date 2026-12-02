import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { selectStatus } from '../authSlice';
import { useLoginMutation } from '../authApi';
import { getApiError, errorMessage } from '../../../utils/apiError';
import Button from '../../../components/Button';
import FormField, { inputClass } from '../../../components/FormField';
import Logo from '../../../components/Logo';
import LanguageSwitcher from '../../../components/LanguageSwitcher';
import Splash from '../../../components/Splash';

export default function LoginPage() {
  const { t } = useTranslation();
  const status = useSelector(selectStatus);
  const [login, { isLoading }] = useLoginMutation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  if (status === 'loading') return <Splash />;
  // 10a (owner): a sign-in always lands on the overview; /admin sends refill-only staff to /refill.
  if (status === 'authenticated') return <Navigate to="/admin" replace />;

  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!values.email.trim()) next.email = t('auth.emailRequired');
    if (!values.password) next.password = t('auth.passwordRequired');
    setErrors(next);
    setFormError('');
    if (Object.keys(next).length > 0) return;

    const result = await login({ email: values.email.trim(), password: values.password });
    if (result.error) {
      const apiError = getApiError(result.error);
      setFormError(
        apiError.status === 401 ? t('auth.invalidCredentials') : errorMessage(t, apiError),
      );
    }
  };

  return (
    <div className="flex min-h-full items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-between">
          <Logo size={32} withName name={t('common.appName')} />
          <LanguageSwitcher />
        </div>
        <form
          onSubmit={onSubmit}
          noValidate
          className="space-y-4 rounded-lg border border-line/60 bg-surface p-7 shadow-card"
        >
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t('auth.title')}</h1>
            <p className="mt-1 text-sm text-subtle">{t('auth.subtitle')}</p>
          </div>

          {formError && (
            <p
              role="alert"
              className="rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
            >
              {formError}
            </p>
          )}

          <FormField id="email" label={t('auth.email')} error={errors.email} required>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              dir="ltr"
              value={values.email}
              onChange={onChange}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'email-error' : undefined}
              className={inputClass}
            />
          </FormField>

          <FormField id="password" label={t('auth.password')} error={errors.password} required>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              dir="ltr"
              value={values.password}
              onChange={onChange}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'password-error' : undefined}
              className={inputClass}
            />
          </FormField>

          <Button type="submit" loading={isLoading} className="w-full">
            {t('auth.submit')}
          </Button>
        </form>
      </div>
    </div>
  );
}
