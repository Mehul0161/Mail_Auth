// Email syntax validation

export function validateEmailSyntax(email) {
  if (email === null || email === undefined) {
    return { valid: false, error: 'Email is required and must be a string' };
  }

  if (typeof email !== 'string') {
    return { valid: false, error: 'Email is required and must be a string' };
  }

  if (email.trim().length === 0) {
    return { valid: false, error: 'Email cannot be empty' };
  }

  const atCount = (email.match(/@/g) || []).length;
  if (atCount !== 1) {
    return { valid: false, error: 'Email must contain exactly one @ symbol' };
  }

  const [localPart, domain] = email.split('@');
  
  if (!domain || !domain.includes('.')) {
    return { valid: false, error: 'Domain must include a top-level domain' };
  }

  if (email.includes('..')) {
    return { valid: false, error: 'Email cannot contain consecutive dots' };
  }

  if (localPart.startsWith('.') || localPart.endsWith('.')) {
    return { valid: false, error: 'Local part cannot start or end with a dot' };
  }

  if (domain.startsWith('.') || domain.endsWith('.')) {
    return { valid: false, error: 'Domain cannot start or end with a dot' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, error: 'Invalid email format' };
  }

  if (email.length > 320) {
    return { valid: false, error: 'Email exceeds maximum length of 320 characters' };
  }

  return { valid: true };
}

export function extractDomain(email) {
  if (!email || typeof email !== 'string') {
    return null;
  }

  const parts = email.split('@');
  if (parts.length !== 2) {
    return null;
  }

  return parts[1].toLowerCase();
}
