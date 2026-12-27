import { describe, expect, it } from 'vitest';

import { validateSignInCredentials } from '@/app/(main)/signin/constants';
import {
  INITIAL_SIGNUP_FORM,
  evaluatePasswordRules,
  validateSignupStep,
} from '@/app/(main)/signup/constants';

describe('validateSignInCredentials', () => {
  it('requires both email and password', () => {
    expect(validateSignInCredentials('', 'Password1!')).toBeTruthy();
    expect(validateSignInCredentials('user@ugm.ac.id', '')).toBeTruthy();
  });

  it('rejects invalid email format', () => {
    expect(validateSignInCredentials('not-an-email', 'Password1!')).toBeTruthy();
  });

  it('rejects passwords shorter than 8 characters', () => {
    expect(validateSignInCredentials('user@ugm.ac.id', 'Short1!')).toBeTruthy();
  });

  it('accepts valid credentials', () => {
    expect(validateSignInCredentials('user@ugm.ac.id', 'ValidPass1!')).toBeNull();
  });
});

describe('evaluatePasswordRules', () => {
  it('evaluates each password rule independently', () => {
    expect(evaluatePasswordRules('abc')).toEqual({
      hasMinLength: false,
      hasUpperAndLower: false,
      hasNumber: false,
      hasSpecial: false,
      isValid: false,
    });

    expect(evaluatePasswordRules('Abcdefgh')).toEqual({
      hasMinLength: true,
      hasUpperAndLower: true,
      hasNumber: false,
      hasSpecial: false,
      isValid: false,
    });

    expect(evaluatePasswordRules('test12345')).toEqual({
      hasMinLength: true,
      hasUpperAndLower: false,
      hasNumber: true,
      hasSpecial: false,
      isValid: false,
    });

    expect(evaluatePasswordRules('ValidPass1!')).toEqual({
      hasMinLength: true,
      hasUpperAndLower: true,
      hasNumber: true,
      hasSpecial: true,
      isValid: true,
    });
  });

  it('rejects unsupported special characters outside @$!%*?&', () => {
    const result = evaluatePasswordRules('ValidPass1#');
    expect(result.hasSpecial).toBe(false);
    expect(result.isValid).toBe(false);
  });
});

describe('validateSignupStep', () => {
  it('validates step 1 email, password strength, and confirmation', () => {
    expect(validateSignupStep(1, INITIAL_SIGNUP_FORM)).toBeTruthy();
    expect(
      validateSignupStep(1, {
        ...INITIAL_SIGNUP_FORM,
        email: 'student@ugm.ac.id',
        password: 'ValidPass1!',
        confirmPassword: 'Mismatch1!',
      }),
    ).toBeTruthy();
    expect(
      validateSignupStep(1, {
        ...INITIAL_SIGNUP_FORM,
        email: 'student@ugm.ac.id',
        password: 'ValidPass1!',
        confirmPassword: 'ValidPass1!',
      }),
    ).toBeNull();
  });

  it('validates step 2 names, allows optional step 3, and requires terms on step 4', () => {
    expect(validateSignupStep(2, INITIAL_SIGNUP_FORM)).toBeTruthy();
    expect(
      validateSignupStep(2, {
        ...INITIAL_SIGNUP_FORM,
        firstName: 'Ayu',
        lastName: 'Pratiwi',
      }),
    ).toBeNull();
    expect(validateSignupStep(3, INITIAL_SIGNUP_FORM)).toBeNull();
    expect(validateSignupStep(4, INITIAL_SIGNUP_FORM)).toBeTruthy();
    expect(
      validateSignupStep(4, {
        ...INITIAL_SIGNUP_FORM,
        agreeToTerms: true,
      }),
    ).toBeNull();
  });
});
