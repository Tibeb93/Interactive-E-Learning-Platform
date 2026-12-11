const MIN_LENGTH = Math.max(8, Number(import.meta.env.VITE_PASSWORD_MIN_LENGTH) || 8);

export function getPasswordRequirements(password = '') {
  const val = typeof password === 'string' ? password : '';
  return [
    { key: 'length', label: `at least ${MIN_LENGTH} characters`, met: val.length >= MIN_LENGTH },
    { key: 'upper', label: 'an uppercase letter (A-Z)', met: /[A-Z]/.test(val) },
    { key: 'lower', label: 'a lowercase letter (a-z)', met: /[a-z]/.test(val) },
    { key: 'number', label: 'a number (0-9)', met: /[0-9]/.test(val) },
    { key: 'special', label: 'a special character (!@#$%^&*)', met: /[^A-Za-z0-9]/.test(val) }
  ];
}

export function getUnmetPasswordRules(password = '') {
  return getPasswordRequirements(password).filter((r) => !r.met);
}

export function validatePasswordStrength(password = '') {
  const failed = getUnmetPasswordRules(password);
  if (failed.length > 0) {
    return {
      valid: false,
      error: `Password must include: ${failed.map((r) => r.label).join(', ')}.`
    };
  }
  return { valid: true };
}
