// Site copy, edited through the CMS. Each page has one file holding both languages
// ({ "en": {...}, "bg": {...} }), so the CMS can show English and Bulgarian side by side.
import main from './main.json';
import gallery from './gallery.json';

type MainTranslations = (typeof main)['en'];
type GalleryTranslations = (typeof gallery)['en'];
export type Translations = MainTranslations & { gallery: GalleryTranslations };

export function useTranslations(locale: string | undefined): Translations {
  const key = locale === 'bg' ? 'bg' : 'en';
  return { ...(main[key] as MainTranslations), gallery: gallery[key] as GalleryTranslations };
}
