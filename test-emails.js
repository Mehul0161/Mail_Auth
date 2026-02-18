// Test runner - reads emails from test-emails.txt and verifies them

import { readFileSync } from 'fs';
import { verifyEmail } from './src/verifyEmail.js';

function readTestEmails() {
  try {
    const content = readFileSync('test-emails.txt', 'utf-8');
    const lines = content.split('\n');
    
    return lines
      .map(line => line.trim())
      .filter(line => {
        // Skip empty lines and comments
        return line.length > 0 && !line.startsWith('#');
      });
  } catch (error) {
    console.error('Error reading test-emails.txt:', error.message);
    console.log('\nCreating test-emails.txt file...');
    return [];
  }
}

// Format result for display
function formatResult(email, result) {
  const status = {
    'valid': '✅ VALID',
    'invalid': '❌ INVALID',
    'unknown': '⚠️  UNKNOWN'
  };
  
  const statusIcon = status[result.result] || '❓ UNKNOWN';
  
  return {
    email,
    status: statusIcon,
    result: result.result,
    resultcode: result.resultcode,
    subresult: result.subresult,
    domain: result.domain,
    mxRecords: result.mxRecords.length > 0 ? result.mxRecords : 'None',
    executiontime: `${result.executiontime.toFixed(3)}s`,
    error: result.error || 'None',
    timestamp: result.timestamp,
    didyoumean: result.didyoumean || 'None'
  };
}

// Main test function
async function testEmails() {
  console.log('='.repeat(80));
  console.log('Email Verification Module - Test Runner');
  console.log('='.repeat(80));
  console.log();
  
  const emails = readTestEmails();
  
  if (emails.length === 0) {
    console.log('No emails found in test-emails.txt');
    console.log('Please add email addresses to test-emails.txt (one per line)');
    return;
  }
  
  console.log(`Found ${emails.length} email(s) to test:\n`);
  emails.forEach((email, index) => {
    console.log(`  ${index + 1}. ${email}`);
  });
  console.log();
  console.log('='.repeat(80));
  console.log('Testing emails...');
  console.log('='.repeat(80));
  console.log();
  
  const results = [];
  
  for (let i = 0; i < emails.length; i++) {
    const email = emails[i];
    console.log(`[${i + 1}/${emails.length}] Testing: ${email}`);
    console.log('-'.repeat(80));
    
    try {
      const startTime = Date.now();
      const result = await verifyEmail(email);
      const totalTime = Date.now() - startTime;
      
      const formatted = formatResult(email, result);
      results.push(formatted);
      
      // Display result
      console.log(`Status: ${formatted.status}`);
      console.log(`Result: ${formatted.result} (code: ${formatted.resultcode})`);
      console.log(`Subresult: ${formatted.subresult}`);
      console.log(`Domain: ${formatted.domain || 'N/A'}`);
      console.log(`MX Records: ${Array.isArray(formatted.mxRecords) ? formatted.mxRecords.join(', ') : formatted.mxRecords}`);
      console.log(`Execution Time: ${formatted.executiontime}`);
      
      if (formatted.didyoumean !== 'None') {
        console.log(`💡 Did you mean: ${formatted.didyoumean}`);
      }
      
      if (formatted.error !== 'None') {
        console.log(`Error: ${formatted.error}`);
      }
      
      console.log(`Timestamp: ${formatted.timestamp}`);
      console.log();
      
      // Show full JSON for detailed inspection
      console.log('Full JSON Output:');
      console.log(JSON.stringify(result, null, 2));
      console.log();
      
    } catch (error) {
      console.error(`❌ Error testing ${email}:`, error.message);
      console.log();
    }
  }
  
  // Summary
  console.log('='.repeat(80));
  console.log('Test Summary');
  console.log('='.repeat(80));
  console.log();
  
  const validCount = results.filter(r => r.result === 'valid').length;
  const invalidCount = results.filter(r => r.result === 'invalid').length;
  const unknownCount = results.filter(r => r.result === 'unknown').length;
  const typoCount = results.filter(r => r.didyoumean !== 'None').length;
  
  console.log(`Total tested: ${results.length}`);
  console.log(`✅ Valid: ${validCount}`);
  console.log(`❌ Invalid: ${invalidCount}`);
  console.log(`⚠️  Unknown: ${unknownCount}`);
  console.log(`💡 Typos detected: ${typoCount}`);
  console.log();
  
  // Show emails with typos
  if (typoCount > 0) {
    console.log('Emails with typos detected:');
    results
      .filter(r => r.didyoumean !== 'None')
      .forEach(r => {
        console.log(`  • ${r.email} → ${r.didyoumean}`);
      });
    console.log();
  }
  
  console.log('='.repeat(80));
  console.log('Testing complete!');
  console.log('='.repeat(80));
}

// Run tests
testEmails().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
