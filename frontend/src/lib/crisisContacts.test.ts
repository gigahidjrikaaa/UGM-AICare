import { describe, expect, it } from 'vitest';
import {
  CRISIS_BANNER_TEXT_ID,
  CRISIS_HOTLINE_LIST,
  EMERGENCY_DISPATCH,
  IMMEDIATE_HELP_CONTACTS,
  MEDICAL_EMERGENCY,
  SEJIWA,
  UGM_CRISIS_CENTER,
  UGM_GMC,
  toTelHref,
  toWhatsAppHref,
} from './crisisContacts';

describe('crisisContacts', () => {
  it('exposes canonical verified numbers matching backend crisis_resources.py', () => {
    expect(EMERGENCY_DISPATCH.displayPhone).toBe('112');
    expect(EMERGENCY_DISPATCH.telHref).toBe('tel:112');

    expect(SEJIWA.displayPhone).toBe('119 ext. 8');
    expect(SEJIWA.telHref).toBe('tel:119');
    expect(SEJIWA.extensionHintId).toContain('8');
    expect(SEJIWA.extensionHintEn).toContain('8');

    expect(UGM_CRISIS_CENTER.displayPhone).toBe('0851-0111-0800');
    expect(UGM_CRISIS_CENTER.telHref).toBe('tel:+6285101110800');
    expect(UGM_CRISIS_CENTER.whatsappHref).toBe('https://wa.me/6285101110800');

    expect(MEDICAL_EMERGENCY.displayPhone).toBe('119');
    expect(MEDICAL_EMERGENCY.telHref).toBe('tel:119');

    expect(UGM_GMC.displayPhone).toBe('+62 (0274) 551412');
    expect(UGM_GMC.telHref).toBe('tel:+62274551412');
    expect(UGM_GMC.operatingHours.trim().length).toBeGreaterThan(0);
  });

  it('uses dialable tel: and wa.me URIs with no extensions or whitespace', () => {
    for (const contact of [...CRISIS_HOTLINE_LIST, ...IMMEDIATE_HELP_CONTACTS]) {
      expect(contact.telHref).toMatch(/^tel:\+?\d+$/);
      if (contact.whatsappHref) {
        expect(contact.whatsappHref).toMatch(/^https:\/\/wa\.me\/\d+$/);
      }
      expect(contact.title.trim().length).toBeGreaterThan(0);
      expect(contact.shortLabel.trim().length).toBeGreaterThan(0);
      expect(contact.descriptionId.trim().length).toBeGreaterThan(0);
      expect(contact.descriptionEn.trim().length).toBeGreaterThan(0);
      expect(contact.displayPhone.trim().length).toBeGreaterThan(0);
      expect(contact.hours.trim().length).toBeGreaterThan(0);
    }

    expect(UGM_GMC.telHref).toMatch(/^tel:\+?\d+$/);
    expect(UGM_GMC.whatsappHref).toMatch(/^https:\/\/wa\.me\/\d+$/);
  });

  it('normalizes phone helpers safely and includes all core hotlines in banner text', () => {
    expect(toTelHref('+62 (0274) 551-412')).toBe('tel:+620274551412');
    expect(toWhatsAppHref('+62 851-0111-0800')).toBe('https://wa.me/6285101110800');

    expect(CRISIS_BANNER_TEXT_ID).toContain('119 ext. 8');
    expect(CRISIS_BANNER_TEXT_ID).toContain('0851-0111-0800');
    expect(CRISIS_BANNER_TEXT_ID).toContain('112');
  });

  it('keeps unique ids across hotline lists', () => {
    const hotlineIds = CRISIS_HOTLINE_LIST.map((c) => c.id);
    expect(new Set(hotlineIds).size).toBe(hotlineIds.length);
  });
});
