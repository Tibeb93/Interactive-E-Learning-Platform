import React from 'react';
import { getUnmetPasswordRules } from '../../utils/passwordValidator';

/**
 * Stays hidden while empty or valid.
 * Only renders when a user enters a password that violates one or more rules,
 * displaying the exact missing part(s) in red text.
 */
export default function PasswordRequirements({ password }) {
  if (!password) return null;

  const missing = getUnmetPasswordRules(password);
  if (missing.length === 0) return null;

  return (
    <p className="mt-1.5 text-xs font-medium text-rose-600 leading-relaxed">
      Missing: {missing.map((rule) => rule.label).join(', ')}.
    </p>
  );
}
