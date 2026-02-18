// Typo detection - suggests corrections for common email domain typos

import { levenshteinDistance } from './utils/levenshtein.js';
import { extractDomain } from './utils/emailValidator.js';

const COMMON_DOMAINS = [
  'gmail.com',
  'yahoo.com',
  'hotmail.com',
  'outlook.com',
  'icloud.com',
  'aol.com',
  'protonmail.com',
  'mail.com',
  'yandex.com',
  'zoho.com',
  'gmx.com',
  'live.com',
  'msn.com',
  'comcast.net',
  'verizon.net',
  'att.net',
  'sbcglobal.net'
];

const COMMON_TYPOS = {
  'gmial.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'yahooo.com': 'yahoo.com',
  'yaho.com': 'yahoo.com',
  'yahoo.co': 'yahoo.com',
  'hotmial.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'hotmail.co': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outlook.co': 'outlook.com',
  'outlook.cm': 'outlook.com',
  'outllok.com': 'outlook.com'
};

export function getDidYouMean(email) {
  if (!email || typeof email !== 'string') {
    return null;
  }

  const domain = extractDomain(email);
  if (!domain) {
    return null;
  }

  if (COMMON_TYPOS[domain]) {
    const correctedDomain = COMMON_TYPOS[domain];
    const [localPart] = email.split('@');
    return `${localPart}@${correctedDomain}`;
  }

  let bestMatch = null;
  let minDistance = Infinity;
  const threshold = 2;

  for (const commonDomain of COMMON_DOMAINS) {
    if (domain === commonDomain) {
      return null;
    }

    const distance = levenshteinDistance(domain, commonDomain);
    
    if (distance <= threshold && distance < minDistance) {
      minDistance = distance;
      bestMatch = commonDomain;
    }
  }

  if (bestMatch) {
    const [localPart] = email.split('@');
    return `${localPart}@${bestMatch}`;
  }

  return null;
}
