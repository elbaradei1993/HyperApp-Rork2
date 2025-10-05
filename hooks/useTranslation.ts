import { useSettings } from '@/contexts/SettingsContext';

export const useTranslation = () => {
  const { t } = useSettings();
  return { t };
};
