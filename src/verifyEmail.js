// Email verification module - validates syntax, checks DNS, and verifies mailbox via SMTP

import dns from 'dns/promises';
import { validateEmailSyntax, extractDomain } from './utils/emailValidator.js';
import { checkSMTP } from './utils/smtpChecker.js';
import { getDidYouMean } from './didYouMean.js';

export async function verifyEmail(email) {
  const startTime = Date.now();
  const timestamp = new Date().toISOString();

  const result = {
    email: email || null,
    result: 'unknown',
    resultcode: 3,
    subresult: 'unknown',
    domain: null,
    mxRecords: [],
    executiontime: 0,
    error: null,
    timestamp,
    didyoumean: null
  };

  try {
    // Check for typos early
    const suggestion = getDidYouMean(email);
    if (suggestion) {
      result.didyoumean = suggestion;
      result.subresult = 'typo_detected';
      result.result = 'invalid';
      result.resultcode = 6;
      result.executiontime = (Date.now() - startTime) / 1000;
      return result;
    }

    const validation = validateEmailSyntax(email);

    if (!validation.valid) {
      result.result = 'invalid';
      result.resultcode = 6;
      if (result.subresult !== 'typo_detected') {
        result.subresult = 'syntax_error';
      }
      result.error = validation.error;
      result.executiontime = (Date.now() - startTime) / 1000;
      return result;
    }

    const domain = extractDomain(email);
    result.domain = domain;

    let mxRecords;
    try {
      mxRecords = await dns.resolveMx(domain);

      // Filter out invalid or Null MX records (RFC 7505)
      mxRecords = mxRecords.filter(mx => mx.exchange && mx.exchange !== '.');

      if (!mxRecords || mxRecords.length === 0) {
        result.result = 'invalid';
        result.resultcode = 6;
        result.subresult = 'no_mx_records';
        result.error = 'No valid MX records found for domain';
        result.executiontime = (Date.now() - startTime) / 1000;
        return result;
      }

      mxRecords.sort((a, b) => a.priority - b.priority);
      result.mxRecords = mxRecords.map(mx => mx.exchange);

    } catch (dnsError) {
      result.result = 'unknown';
      result.resultcode = 3;
      result.subresult = 'dns_error';
      result.error = `DNS lookup failed: ${dnsError.message}`;
      result.executiontime = (Date.now() - startTime) / 1000;
      return result;
    }

    let smtpResult = null;
    let lastError = null;

    // Only try top 2 MX records to avoid Lambda timeout on restricted networks
    const recordsToTry = mxRecords.slice(0, 2);

    for (const mxRecord of recordsToTry) {
      try {
        // Use a 5-second timeout for each attempt
        smtpResult = await checkSMTP(mxRecord.exchange, email, 5000);

        if (smtpResult.subresult === 'mailbox_exists') {
          result.result = 'valid';
          result.resultcode = 1;
          if (result.subresult !== 'typo_detected') {
            result.subresult = 'mailbox_exists';
          }
          result.error = null;
          result.executiontime = (Date.now() - startTime) / 1000;
          return result;
        } else if (smtpResult.subresult === 'mailbox_does_not_exist') {
          result.result = 'invalid';
          result.resultcode = 6;
          if (result.subresult !== 'typo_detected') {
            result.subresult = 'mailbox_does_not_exist';
          }
          result.error = null;
          result.executiontime = (Date.now() - startTime) / 1000;
          return result;
        } else if (smtpResult.subresult === 'greylisted') {
          lastError = smtpResult.error;
          continue;
        } else {
          lastError = smtpResult.error;
          continue;
        }
      } catch (smtpError) {
        lastError = smtpError.message;
        continue;
      }
    }

    if (smtpResult) {
      result.result = 'unknown';
      result.resultcode = 3;
      result.subresult = smtpResult.subresult || 'smtp_error';
      result.error = smtpResult.error || lastError || 'Could not verify mailbox';
    } else {
      result.result = 'unknown';
      result.resultcode = 3;
      result.subresult = 'smtp_error';
      result.error = lastError || 'Failed to connect to any MX server';
    }

  } catch (error) {
    result.result = 'unknown';
    result.resultcode = 3;
    result.subresult = 'unexpected_error';
    result.error = error.message || 'Unexpected error during verification';
  }

  result.executiontime = (Date.now() - startTime) / 1000;
  return result;
}
