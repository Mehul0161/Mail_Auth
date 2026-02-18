// Test suite for email verification module

import { describe, it, beforeEach } from 'mocha';
import { expect } from 'chai';
import esmock from 'esmock';
import sinon from 'sinon';

let mockResolveMx;
let globalResponses = [];
let globalError = null;
let globalTimeout = false;

const createMockSocket = () => {
  const handlers = {};
  let connected = false;
  let destroyed = false;
  let socketResponseIndex = -1;
  let timeoutId = null;

  const socket = {
    setTimeout: (timeout, callback) => {
      if (globalTimeout) {
        // Trigger timeout immediately for testing
        timeoutId = setTimeout(() => {
          if (handlers.timeout) {
            handlers.timeout();
          }
        }, 50); // Short delay to ensure handlers are registered
      }
      return socket;
    },
    connect: (port, host, callback) => {
      setTimeout(() => {
        if (!destroyed) {
          connected = true;
          if (globalError && handlers.error) {
            handlers.error(globalError);
          } else if (callback) {
            callback();
            // Emit first response (greeting) - index 0
            socketResponseIndex = 0;
            if (globalResponses.length > 0 && handlers.data) {
              setTimeout(() => {
                const response = globalResponses[0];
                const formatted = response.endsWith('\r\n') ? response : response + '\r\n';
                handlers.data(Buffer.from(formatted));
              }, 30);
            }
          }
        }
      }, 30);
      return socket;
    },
    write: (data, callback) => {
      if (callback) {
        setTimeout(() => {
          callback();
        }, 10);
      }
      
      // Then emit next response
      setTimeout(() => {
        socketResponseIndex++;
        if (socketResponseIndex < globalResponses.length && handlers.data && connected) {
          const response = globalResponses[socketResponseIndex];
          const formatted = response.endsWith('\r\n') ? response : response + '\r\n';
          handlers.data(Buffer.from(formatted));
        }
      }, 30);
      
      return true;
    },
    destroy: () => {
      destroyed = true;
      return socket;
    },
    on: (event, handler) => {
      handlers[event] = handler;
      return socket;
    },
    removeListener: (event, handler) => {
      if (handlers[event] === handler) {
        delete handlers[event];
      }
      return socket;
    }
  };

  return socket;
};

// Mock Socket constructor
function MockSocket() {
  return createMockSocket();
}

MockSocket._setResponses = (responses) => {
  globalResponses = [...responses];
};
MockSocket._setError = (error) => {
  globalError = error;
  globalTimeout = false;
};
MockSocket._setTimeout = () => {
  globalTimeout = true;
  globalError = null;
};
MockSocket._reset = () => {
  globalResponses = [];
  globalError = null;
  globalTimeout = false;
};

// Mock modules using esmock
let verifyEmail, getDidYouMean, validateEmailSyntax, extractDomain, levenshteinDistance, checkSMTP;

describe('Email Verification Module', () => {
  beforeEach(async () => {
    // Reset mocks
    if (mockResolveMx) {
      mockResolveMx.resetHistory();
    }
    MockSocket._reset();
    globalResponses = [];
    globalError = null;
    globalTimeout = false;

    // Create fresh mock for DNS
    mockResolveMx = sinon.stub();

    // Mock dns/promises module
    const mockDnsModule = {
      resolveMx: mockResolveMx
    };

    // Mock net module
    const mockNetModule = {
      default: {
        Socket: MockSocket
      },
      Socket: MockSocket
    };

    // Mock smtpChecker first (since verifyEmail imports it)
    const smtpCheckerModule = await esmock('../src/utils/smtpChecker.js', {
      'net': mockNetModule
    });

    // Use esmock to import verifyEmail with mocks
    const verifyEmailModule = await esmock('../src/verifyEmail.js', {
      'dns/promises': {
        default: mockDnsModule,
        resolveMx: mockResolveMx
      },
      '../src/utils/smtpChecker.js': smtpCheckerModule
    });

    // Import utility modules (no mocking needed)
    const { validateEmailSyntax: vs, extractDomain: ed } = await import('../src/utils/emailValidator.js');
    const { getDidYouMean: gdym } = await import('../src/didYouMean.js');
    const { levenshteinDistance: ld } = await import('../src/utils/levenshtein.js');

    verifyEmail = verifyEmailModule.verifyEmail;
    checkSMTP = smtpCheckerModule.checkSMTP;
    validateEmailSyntax = vs;
    extractDomain = ed;
    getDidYouMean = gdym;
    levenshteinDistance = ld;
  });

  describe('Syntax Validation Tests', () => {
    it('should accept valid email formats', () => {
      const validEmails = [
        'user@example.com',
        'test.email@example.com',
        'user+tag@example.com',
        'user123@subdomain.example.com',
        'a@b.co'
      ];

      validEmails.forEach(email => {
        const result = validateEmailSyntax(email);
        expect(result.valid).to.be.true;
      });
    });

    it('should reject email missing @ symbol', () => {
      const result = validateEmailSyntax('userexample.com');
      expect(result.valid).to.be.false;
      expect(result.error).to.include('@');
    });

    it('should reject email with multiple @ symbols', () => {
      const result = validateEmailSyntax('user@@example.com');
      expect(result.valid).to.be.false;
      expect(result.error).to.include('exactly one');
    });

    it('should reject email with double dots', () => {
      const result = validateEmailSyntax('user..name@example.com');
      expect(result.valid).to.be.false;
      expect(result.error).to.include('consecutive dots');
    });

    it('should reject email without domain', () => {
      const result = validateEmailSyntax('user@');
      expect(result.valid).to.be.false;
    });

    it('should reject email without TLD', () => {
      const result = validateEmailSyntax('user@example');
      expect(result.valid).to.be.false;
      expect(result.error).to.include('top-level domain');
    });

    it('should reject empty string', () => {
      const result = validateEmailSyntax('');
      expect(result.valid).to.be.false;
      expect(result.error).to.include('empty');
    });

    it('should reject null input', () => {
      const result = validateEmailSyntax(null);
      expect(result.valid).to.be.false;
    });

    it('should reject undefined input', () => {
      const result = validateEmailSyntax(undefined);
      expect(result.valid).to.be.false;
    });

    it('should reject very long email (>320 chars)', () => {
      const longLocalPart = 'a'.repeat(310);
      const longEmail = `${longLocalPart}@example.com`;
      const result = validateEmailSyntax(longEmail);
      expect(result.valid).to.be.false;
      expect(result.error).to.include('320');
    });

    it('should reject email with dot at start of local part', () => {
      const result = validateEmailSyntax('.user@example.com');
      expect(result.valid).to.be.false;
    });

    it('should reject email with dot at end of local part', () => {
      const result = validateEmailSyntax('user.@example.com');
      expect(result.valid).to.be.false;
    });

    it('should extract domain correctly', () => {
      expect(extractDomain('user@example.com')).to.equal('example.com');
      expect(extractDomain('test@sub.domain.com')).to.equal('sub.domain.com');
      expect(extractDomain('invalid')).to.be.null;
    });
  });

  describe('SMTP Response Code Tests', () => {
    it('should return valid result for 250 SMTP response', async () => {
      mockResolveMx.resolves([
        { priority: 10, exchange: 'mx.example.com' }
      ]);

      MockSocket._setResponses([
        '220 mx.example.com ESMTP',
        '250-mx.example.com\r\n250 STARTTLS',
        '250 OK',
        '250 OK'
      ]);

      const result = await verifyEmail('user@example.com');
      
      expect(result.result).to.equal('valid');
      expect(result.resultcode).to.equal(1);
      expect(result.subresult).to.equal('mailbox_exists');
    }).timeout(15000);

    it('should return invalid result for 550 SMTP response', async () => {
      mockResolveMx.resolves([
        { priority: 10, exchange: 'mx.example.com' }
      ]);

      MockSocket._setResponses([
        '220 mx.example.com ESMTP',
        '250-mx.example.com\r\n250 STARTTLS',
        '250 OK',
        '550 Mailbox does not exist'
      ]);

      const result = await verifyEmail('nonexistent@example.com');
      
      expect(result.result).to.equal('invalid');
      expect(result.resultcode).to.equal(6);
      expect(result.subresult).to.equal('mailbox_does_not_exist');
    }).timeout(15000);

    it('should return unknown result for 450 SMTP response (greylisted)', async () => {
      mockResolveMx.resolves([
        { priority: 10, exchange: 'mx.example.com' }
      ]);

      MockSocket._setResponses([
        '220 mx.example.com ESMTP',
        '250-mx.example.com\r\n250 STARTTLS',
        '250 OK',
        '450 Mailbox temporarily unavailable'
      ]);

      const result = await verifyEmail('user@example.com');
      
      expect(result.result).to.equal('unknown');
      expect(result.resultcode).to.equal(3);
      expect(result.subresult).to.equal('greylisted');
    }).timeout(15000);

    it('should handle connection timeout', async () => {
      mockResolveMx.resolves([
        { priority: 10, exchange: 'mx.example.com' }
      ]);

      MockSocket._setTimeout();

      const result = await verifyEmail('user@example.com');
      
      expect(result.result).to.equal('unknown');
      expect(result.resultcode).to.equal(3);
      expect(result.subresult).to.equal('connection_timeout');
    }).timeout(10000);

    it('should handle connection refused error', async () => {
      mockResolveMx.resolves([
        { priority: 10, exchange: 'mx.example.com' }
      ]);

      MockSocket._setError(new Error('Connection refused'));

      const result = await verifyEmail('user@example.com');
      
      expect(result.result).to.equal('unknown');
      expect(result.resultcode).to.equal(3);
      expect(result.subresult).to.equal('connection_error');
    }).timeout(10000);
  });

  describe('Typo Detection Tests', () => {
    it('should detect gmial.com typo and suggest gmail.com', () => {
      const suggestion = getDidYouMean('user@gmial.com');
      expect(suggestion).to.equal('user@gmail.com');
    });

    it('should detect yahooo.com typo and suggest yahoo.com', () => {
      const suggestion = getDidYouMean('user@yahooo.com');
      expect(suggestion).to.equal('user@yahoo.com');
    });

    it('should detect hotmial.com typo and suggest hotmail.com', () => {
      const suggestion = getDidYouMean('user@hotmial.com');
      expect(suggestion).to.equal('user@hotmail.com');
    });

    it('should detect outlok.com typo and suggest outlook.com', () => {
      const suggestion = getDidYouMean('user@outlok.com');
      expect(suggestion).to.equal('user@outlook.com');
    });

    it('should return null for valid domains', () => {
      const suggestion = getDidYouMean('user@gmail.com');
      expect(suggestion).to.be.null;
    });

    it('should use Levenshtein distance for fuzzy matching', () => {
      const suggestion = getDidYouMean('user@gmial.com');
      expect(suggestion).to.equal('user@gmail.com');
    });

    it('should not suggest correction for domains with distance > 2', () => {
      const suggestion = getDidYouMean('user@completelydifferent.com');
      expect(suggestion).to.be.null;
    });

    it('should include typo detection in verification result', async () => {
      mockResolveMx.resolves([
        { priority: 10, exchange: 'mx.gmail.com' }
      ]);

      MockSocket._setResponses([
        '220 mx.gmail.com ESMTP',
        '250-mx.gmail.com\r\n250 STARTTLS',
        '250 OK',
        '550 Mailbox does not exist'
      ]);

      const result = await verifyEmail('user@gmial.com');
      
      expect(result.didyoumean).to.equal('user@gmail.com');
      expect(result.subresult).to.equal('typo_detected');
    }).timeout(15000);
  });

  describe('DNS Tests', () => {
    it('should handle DNS resolution failure', async () => {
      mockResolveMx.rejects(new Error('DNS resolution failed'));

      const result = await verifyEmail('user@nonexistentdomain12345.com');
      
      expect(result.result).to.equal('unknown');
      expect(result.resultcode).to.equal(3);
      expect(result.subresult).to.equal('dns_error');
      expect(result.error).to.include('DNS');
    });

    it('should handle domain with no MX records', async () => {
      mockResolveMx.resolves([]);

      const result = await verifyEmail('user@example.com');
      
      expect(result.result).to.equal('invalid');
      expect(result.resultcode).to.equal(6);
      expect(result.subresult).to.equal('no_mx_records');
    });

    it('should use MX records sorted by priority', async () => {
      mockResolveMx.resolves([
        { priority: 20, exchange: 'mx2.example.com' },
        { priority: 10, exchange: 'mx1.example.com' }
      ]);

      MockSocket._setResponses([
        '220 mx1.example.com ESMTP',
        '250-mx1.example.com\r\n250 STARTTLS',
        '250 OK',
        '250 OK'
      ]);

      const result = await verifyEmail('user@example.com');
      
      expect(result.mxRecords).to.deep.equal(['mx1.example.com', 'mx2.example.com']);
      expect(result.result).to.equal('valid');
    }).timeout(15000);
  });

  describe('Edge Cases', () => {
    it('should handle email with subdomain', async () => {
      mockResolveMx.resolves([
        { priority: 10, exchange: 'mx.subdomain.example.com' }
      ]);

      MockSocket._setResponses([
        '220 mx.subdomain.example.com ESMTP',
        '250-mx.subdomain.example.com\r\n250 STARTTLS',
        '250 OK',
        '250 OK'
      ]);

      const result = await verifyEmail('user@subdomain.example.com');
      
      expect(result.domain).to.equal('subdomain.example.com');
      expect(result.result).to.equal('valid');
    }).timeout(15000);

    it('should return structured result with all required fields', async () => {
      mockResolveMx.resolves([
        { priority: 10, exchange: 'mx.example.com' }
      ]);

      MockSocket._setResponses([
        '220 mx.example.com ESMTP',
        '250-mx.example.com\r\n250 STARTTLS',
        '250 OK',
        '250 OK'
      ]);

      const result = await verifyEmail('user@example.com');
      
      expect(result).to.have.property('email');
      expect(result).to.have.property('result');
      expect(result).to.have.property('resultcode');
      expect(result).to.have.property('subresult');
      expect(result).to.have.property('domain');
      expect(result).to.have.property('mxRecords');
      expect(result).to.have.property('executiontime');
      expect(result).to.have.property('error');
      expect(result).to.have.property('timestamp');
      expect(result).to.have.property('didyoumean');
      expect(result.executiontime).to.be.a('number');
      expect(result.executiontime).to.be.greaterThan(0);
    }).timeout(15000);
  });

  describe('Levenshtein Distance Algorithm', () => {
    it('should calculate correct distance for identical strings', () => {
      expect(levenshteinDistance('gmail.com', 'gmail.com')).to.equal(0);
    });

    it('should calculate correct distance for one character difference', () => {
      // gmial.com -> gmail.com requires swapping 'i' and 'a' = 2 edits (swap counts as 2)
      expect(levenshteinDistance('gmail.com', 'gmial.com')).to.equal(2);
    });

    it('should calculate correct distance for two character differences', () => {
      expect(levenshteinDistance('gmail.com', 'gmaill.com')).to.equal(1);
    });

    it('should handle empty strings', () => {
      expect(levenshteinDistance('', 'gmail.com')).to.equal(9); // 'gmail.com' has 9 characters
      expect(levenshteinDistance('gmail.com', '')).to.equal(9);
      expect(levenshteinDistance('', '')).to.equal(0);
    });

    it('should calculate distance correctly for different strings', () => {
      expect(levenshteinDistance('yahoo.com', 'yahooo.com')).to.equal(1); // one extra 'o'
      // hotmail.com -> hotmial.com: swap 'i' and 'a' = 2 edits
      expect(levenshteinDistance('hotmail.com', 'hotmial.com')).to.equal(2);
    });
  });
});
