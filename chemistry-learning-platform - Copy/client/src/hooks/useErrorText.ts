import { useTranslation } from 'react-i18next';
import { ApiError } from '../services/api';

// Turns server error codes into translated messages.
export function useErrorText() {
  const { t } = useTranslation();
  const field = (code?: string) => (code ? t(`errors.${code}`, { defaultValue: t('errors.invalid') }) : '');
  const fieldErrors = (e: unknown): Record<string, string> => {
    const out: Record<string, string> = {};
    if (e instanceof ApiError && e.fields) for (const [k, v] of Object.entries(e.fields)) out[k.split('.').pop() || k] = field(v);
    return out;
  };
  const text = (e: unknown) => {
    const code = e instanceof ApiError ? e.code : 'generic';
    return t(`errors.${code}`, { defaultValue: t('errors.generic') });
  };
  return { text, field, fieldErrors };
}
