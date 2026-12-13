import dns from 'dns/promises';

const EMAIL_FORMAT_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const BLOCKED_DISPOSABLE_DOMAINS = new Set([
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'invalid',
  'localhost',
  'mailinator.com',
  'tempmail.com',
  '10minutemail.com',
  'guerrillamail.com',
  'yopmail.com',
  'trashmail.com',
  'sharklasers.com'
]);

function withTimeout(promise, ms = 3500) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      const err = new Error('DNS lookup timed out');
      err.code = 'ETIMEOUT';
      setTimeout(() => reject(err), ms);
    })
  ]);
}

/**
 * Validates that an email is properly formatted, non-disposable,
 * and belongs to an existing domain capable of receiving mail (DNS MX / A check).
 */
export async function validateExistingEmail(rawEmail) {
  const email = typeof rawEmail === 'string' ? rawEmail.toLowerCase().trim() : '';

  if (!email || email.length > 191 || !EMAIL_FORMAT_REGEX.test(email)) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }

  const domain = email.split('@')[1];
  if (!domain) {
    return { valid: false, error: 'Please enter a valid email address.' };
  }

  if (process.env.EMAIL_BLOCK_DISPOSABLE !== 'false' && BLOCKED_DISPOSABLE_DOMAINS.has(domain)) {
    return {
      valid: false,
      error: 'Disposable or placeholder email domains are not allowed. Please use a real email address.'
    };
  }

  if (process.env.EMAIL_VERIFY_MX !== 'false') {
    try {
      const mxRecords = await withTimeout(dns.resolveMx(domain));
      if (Array.isArray(mxRecords) && mxRecords.length > 0) {
        return { valid: true, email };
      }
      return {
        valid: false,
        error: `The email domain "${domain}" cannot receive emails. Please check your email address.`
      };
    } catch (err) {
      // Domain explicitly does not exist or has no MX records
      if (err.code === 'ENOTFOUND' || err.code === 'ENODATA' || err.code === 'ESERVFAIL') {
        try {
          // RFC 5321 fallback: check A record if no MX record exists
          const aRecords = await withTimeout(dns.resolve4(domain), 2000);
          if (Array.isArray(aRecords) && aRecords.length > 0) {
            return { valid: true, email };
          }
        } catch {
          return {
            valid: false,
            error: `The email domain "${domain}" does not exist or cannot receive emails.`
          };
        }
        return {
          valid: false,
          error: `The email domain "${domain}" does not exist or cannot receive emails.`
        };
      }
      // Transient DNS timeout when offline: warn but do not block valid syntax
      console.warn(`[EmailValidator] DNS MX check skipped (${err.code || err.message}) for ${domain}`);
    }
  }

  return { valid: true, email };
}
