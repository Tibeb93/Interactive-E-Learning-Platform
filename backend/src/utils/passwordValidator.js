/**
 * Validates passwords against the .env security configuration:
 * - PASSWORD_MIN_LENGTH (default: 8)
 * - PASSWORD_REQUIRE_UPPERCASE (default: true)
 * - PASSWORD_REQUIRE_LOWERCASE (default: true)
 * - PASSWORD_REQUIRE_NUMBER (default: true)
 * - PASSWORD_REQUIRE_SPECIAL (default: true)
 */
export function getPasswordPolicyConfig() {
  return {
    minLength: Math.max(8, Number(process.env.PASSWORD_MIN_LENGTH) || 8),
    requireUppercase: process.env.PASSWORD_REQUIRE_UPPERCASE !== 'false',
    requireLowercase: process.env.PASSWORD_REQUIRE_LOWERCASE !== 'false',
    requireNumber: process.env.PASSWORD_REQUIRE_NUMBER !== 'false',
    requireSpecial: process.env.PASSWORD_REQUIRE_SPECIAL !== 'false'
  };
}

export function validatePasswordPolicy(password) {
  const policy = getPasswordPolicyConfig();
  const value = typeof password === 'string' ? password : '';
  const missing = [];

  if (value.length < policy.minLength) {
    missing.push(`at least ${policy.minLength} characters`);
  }
  if (policy.requireUppercase && !/[A-Z]/.test(value)) {
    missing.push('an uppercase letter (A-Z)');
  }
  if (policy.requireLowercase && !/[a-z]/.test(value)) {
    missing.push('a lowercase letter (a-z)');
  }
  if (policy.requireNumber && !/[0-9]/.test(value)) {
    missing.push('a number (0-9)');
  }
  if (policy.requireSpecial && !/[^A-Za-z0-9]/.test(value)) {
    missing.push('a special character (!@#$%^&*)');
  }

  if (missing.length > 0) {
    return {
      valid: false,
      error: `Password must include: ${missing.join(', ')}.`
    };
  }

  return { valid: true };
}
