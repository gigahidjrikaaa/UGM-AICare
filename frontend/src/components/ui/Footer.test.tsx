import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nProvider } from '@/i18n/I18nProvider';
import Footer from './Footer';
import MinimalFooter from './MinimalFooter';

const TEST_STORAGE_KEY = 'test_footer_locale';

function renderWithI18n(ui: React.ReactElement) {
  return render(<I18nProvider storageKey={TEST_STORAGE_KEY}>{ui}</I18nProvider>);
}

describe('Footer', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders Indonesian defaults, crisis hotline, navigation links, and disclaimer', () => {
    renderWithI18n(<Footer />);

    expect(
      screen.getByText('Sedang dalam krisis atau butuh bantuan segera?'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /119 ext\. 8/i })).toHaveAttribute(
      'href',
      'tel:119',
    );

    const expectedLinks: Array<[string, string]> = [
      ['Bicara dengan Aika', '/aika'],
      ['Masuk', '/signin'],
      ['Sumber Daya', '/resources'],
      ['Fitur', '/about/features'],
      ['Tentang Aika', '/about/aika'],
      ['Riset & Metodologi', '/about/research'],
      ['Instrumen Klinis', '/about/instruments'],
      ['Privasi & Data', '/about/privacy'],
      ['Kebijakan Privasi', '/privacy'],
      ['Syarat & Ketentuan', '/terms'],
    ];

    for (const [label, href] of expectedLinks) {
      expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', href);
    }

    expect(
      screen.getByText(
        'Aika adalah asisten AI, bukan pengganti layanan medis atau psikologis profesional.',
      ),
    ).toBeInTheDocument();
  });

  it('switches copy between ID and EN via the segmented locale toggle', async () => {
    const user = userEvent.setup();
    renderWithI18n(<Footer />);

    const enButton = screen.getByRole('button', { name: 'EN' });
    const idButton = screen.getByRole('button', { name: 'ID' });
    expect(idButton).toHaveAttribute('aria-pressed', 'true');

    await user.click(enButton);
    expect(enButton).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByText('In crisis or need immediate support?'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Talk with Aika' })).toHaveAttribute(
      'href',
      '/aika',
    );
    expect(screen.getByRole('link', { name: 'Privacy Policy' })).toHaveAttribute(
      'href',
      '/privacy',
    );

    await user.click(idButton);
    expect(
      screen.getByText('Sedang dalam krisis atau butuh bantuan segera?'),
    ).toBeInTheDocument();
  });
});

describe('MinimalFooter', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders legal links and toggles between ID and EN', async () => {
    const user = userEvent.setup();
    renderWithI18n(<MinimalFooter />);

    expect(screen.getByRole('link', { name: 'Privasi' })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: 'Syarat' })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: 'Tentang' })).toHaveAttribute('href', '/about');
    expect(screen.getByRole('link', { name: 'Sumber Daya' })).toHaveAttribute(
      'href',
      '/resources',
    );

    await user.click(screen.getByRole('button', { name: 'EN' }));
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', '/terms');
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/about');
    expect(screen.getByRole('link', { name: 'Resources' })).toHaveAttribute(
      'href',
      '/resources',
    );
  });
});
