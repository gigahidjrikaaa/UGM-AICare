import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { en } from './en';
import { id as idDict } from './id';
import { publicPagesEn, publicPagesId } from './dictionaries/publicPages';
import { staffPagesEn, staffPagesId } from './dictionaries/staffPages';
import { I18nProvider, useI18n } from './I18nProvider';
import { formatDate, formatDateTime, formatYear } from './formatDate';

const TEST_STORAGE_KEY = 'test_i18n_provider_locale';

function TestConsumer() {
  const { locale, setLocale, t } = useI18n();
  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <span data-testid="translated">{t('header.sign_in')}</span>
      <span data-testid="fallback">{t('missing.key', 'Fallback value')}</span>
      <button type="button" onClick={() => setLocale('en')}>
        Switch EN
      </button>
      <button type="button" onClick={() => setLocale('id')}>
        Switch ID
      </button>
    </div>
  );
}

describe('i18n dictionaries', () => {
  it('maintains 100% key parity between en and id with non-empty strings', () => {
    const enKeys = Object.keys(en).sort();
    const idKeys = Object.keys(idDict).sort();

    const missingInId = enKeys.filter((key) => !(key in idDict));
    const missingInEn = idKeys.filter((key) => !(key in en));

    expect(missingInId).toEqual([]);
    expect(missingInEn).toEqual([]);
    expect(enKeys.length).toBeGreaterThan(0);

    for (const key of enKeys) {
      expect(en[key as keyof typeof en].trim().length, `Empty en key: ${key}`).toBeGreaterThan(0);
      expect(
        idDict[key as keyof typeof idDict].trim().length,
        `Empty id key: ${key}`,
      ).toBeGreaterThan(0);
    }
  });

  it('exposes all publicPages keys in both en and id dictionaries with non-empty values', () => {
    const publicEnKeys = Object.keys(publicPagesEn).sort();
    const publicIdKeys = Object.keys(publicPagesId).sort();

    expect(publicEnKeys).toEqual(publicIdKeys);
    for (const key of publicEnKeys) {
      expect(key in en, `Missing publicPages key in en: ${key}`).toBe(true);
      expect(key in idDict, `Missing publicPages key in id: ${key}`).toBe(true);
      expect(en[key as keyof typeof en].trim().length).toBeGreaterThan(0);
      expect(idDict[key as keyof typeof idDict].trim().length).toBeGreaterThan(0);
    }

    expect(en['error.title']).not.toBe(idDict['error.title']);
    expect(en['access_denied.talk_aika']).toBe('Talk to Aika');
    expect(idDict['access_denied.talk_aika']).toBe('Bicara dengan Aika');
    expect(en['counselor_profile.book_with']).toContain('{name}');
    expect(idDict['counselor_profile.book_with']).toContain('{name}');
  });

  it('exposes all staffPages keys in both en and id dictionaries with non-empty values', () => {
    const staffEnKeys = Object.keys(staffPagesEn).sort();
    const staffIdKeys = Object.keys(staffPagesId).sort();

    expect(staffEnKeys).toEqual(staffIdKeys);
    for (const key of staffEnKeys) {
      expect(key in en, `Missing staffPages key in en: ${key}`).toBe(true);
      expect(key in idDict, `Missing staffPages key in id: ${key}`).toBe(true);
      expect(en[key as keyof typeof en].trim().length).toBeGreaterThan(0);
      expect(idDict[key as keyof typeof idDict].trim().length).toBeGreaterThan(0);
    }

    expect(en['admin.cases.title']).not.toBe(idDict['admin.cases.title']);
    expect(en['counselor.dashboard.title']).not.toBe(idDict['counselor.dashboard.title']);
    expect(en['admin.cases.subtitle']).toContain('{count}');
    expect(idDict['admin.cases.subtitle']).toContain('{count}');
  });
});

describe('I18nProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = '';
  });

  it('defaults to id locale and synchronizes document.documentElement.lang on mount', () => {
    render(
      <I18nProvider storageKey={TEST_STORAGE_KEY}>
        <TestConsumer />
      </I18nProvider>,
    );

    expect(screen.getByTestId('locale')).toHaveTextContent('id');
    expect(screen.getByTestId('translated')).toHaveTextContent('Masuk');
    expect(screen.getByTestId('fallback')).toHaveTextContent('Fallback value');
    expect(document.documentElement.lang).toBe('id');
  });

  it('reads persisted locale from localStorage and updates document.documentElement.lang', () => {
    window.localStorage.setItem(TEST_STORAGE_KEY, 'en');

    render(
      <I18nProvider storageKey={TEST_STORAGE_KEY}>
        <TestConsumer />
      </I18nProvider>,
    );

    expect(screen.getByTestId('locale')).toHaveTextContent('en');
    expect(screen.getByTestId('translated')).toHaveTextContent('Sign In');
    expect(document.documentElement.lang).toBe('en');
  });

  it('updates locale, localStorage, and document.documentElement.lang on setLocale', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider storageKey={TEST_STORAGE_KEY}>
        <TestConsumer />
      </I18nProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Switch EN' }));
    await waitFor(() => {
      expect(screen.getByTestId('locale')).toHaveTextContent('en');
      expect(screen.getByTestId('translated')).toHaveTextContent('Sign In');
      expect(document.documentElement.lang).toBe('en');
      expect(window.localStorage.getItem(TEST_STORAGE_KEY)).toBe('en');
    });

    await user.click(screen.getByRole('button', { name: 'Switch ID' }));
    await waitFor(() => {
      expect(screen.getByTestId('locale')).toHaveTextContent('id');
      expect(screen.getByTestId('translated')).toHaveTextContent('Masuk');
      expect(document.documentElement.lang).toBe('id');
      expect(window.localStorage.getItem(TEST_STORAGE_KEY)).toBe('id');
    });
  });
});

describe('formatDate helpers', () => {
  const sampleDate = new Date('2026-08-17T09:30:00Z');

  it('formats dates with date-fns pattern using id and enUS locales', () => {
    expect(formatDate(sampleDate, 'id', 'd MMMM yyyy')).toBe('17 Agustus 2026');
    expect(formatDate(sampleDate, 'en', 'MMMM d, yyyy')).toBe('August 17, 2026');
  });

  it('formats dates and date-times via Intl.DateTimeFormat for id and en', () => {
    const idFormatted = formatDate(sampleDate, 'id');
    const enFormatted = formatDate(sampleDate, 'en');
    expect(idFormatted).toContain('2026');
    expect(enFormatted).toContain('2026');
    expect(idFormatted).not.toBe(enFormatted);

    expect(formatDateTime(sampleDate, 'id')).toContain('2026');
    expect(formatDateTime(sampleDate, 'en')).toContain('2026');
  });

  it('formats year and returns empty string for invalid inputs', () => {
    expect(formatYear(sampleDate, 'id')).toBe('2026');
    expect(formatYear(sampleDate, 'en')).toBe('2026');
    expect(formatDate('not-a-date', 'id')).toBe('');
    expect(formatDateTime('not-a-date', 'en')).toBe('');
  });
});
