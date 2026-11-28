import { useSyncExternalStore } from 'react';

// Which title the app shows first. AniList titles can show the English one
// first (Settings → Catalogs → Anime), with romaji under it; romaji when
// there's no English one. Other catalogs are left as they are. Edit forms
// keep using the raw fields – this is display only.
//
// The app's root subscribes (useTitlePreference), so flipping the setting
// re-renders every screen; components just call titleOf / subtitleOf.

let english = false;
let loaded = false;
const listeners = new Set<() => void>();

export function setPreferEnglish(on: boolean) {
  english = on;
  listeners.forEach((l) => l());
}

/** AniList ids, and titles added to the anime catalog (custom catalog number 9001) – as the main process decides */
const isAnimeTitle = (id: number) => (id > 0 && id < 1_000_000_000) || Math.floor((id - 2_000_000_000) / 100_000) === 9001;

type Titled = { id: number; titleRomaji: string; titleEnglish: string | null };

const englishOf = (s: Titled) =>
  english && s.titleEnglish && isAnimeTitle(s.id) && s.titleEnglish.toLowerCase() !== s.titleRomaji.toLowerCase() ? s.titleEnglish : null;

/** The title to show. */
export function titleOf(s: Titled): string;
export function titleOf(s: Titled | null | undefined): string | undefined;
export function titleOf(s: Titled | null | undefined) {
  return s ? (englishOf(s) ?? s.titleRomaji) : undefined;
}

/** The line under it: the other title (if any). */
export function subtitleOf(s: Titled | null | undefined): string | null {
  if (!s) return null;
  return englishOf(s) ? s.titleRomaji : s.titleEnglish;
}

/** Subscribe the app to the setting (call once, at the root). */
export function useTitlePreference() {
  if (!loaded && typeof window !== 'undefined' && window.GOTPoll) {
    loaded = true;
    window.GOTPoll.settings
      .get()
      .then((s) => setPreferEnglish(s.preferEnglishTitles))
      .catch(() => {});
  }
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => english,
    () => false
  );
}
