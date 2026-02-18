// Quick output format verification script

import { verifyEmail } from './src/verifyEmail.js';

async function testOutputFormat() {
  console.log('Testing Output Format...\n');
  
  // Test 1: Valid email format (will try SMTP connection)
  console.log('=== Test 1: Valid email format ===');
  const result1 = await verifyEmail('test@example.com');
  console.log(JSON.stringify(result1, null, 2));
  console.log('\n');
  
  // Test 2: Invalid email (syntax error)
  console.log('=== Test 2: Invalid email (syntax error) ===');
  const result2 = await verifyEmail('invalid-email');
  console.log(JSON.stringify(result2, null, 2));
  console.log('\n');
  
  // Test 3: Typo detection
  console.log('=== Test 3: Typo detection ===');
  const result3 = await verifyEmail('user@gmial.com');
  console.log(JSON.stringify(result3, null, 2));
  console.log('\n');
  
  // Verify all required fields
  console.log('=== Field Verification ===');
  const requiredFields = [
    'email',
    'result',
    'resultcode',
    'subresult',
    'domain',
    'mxRecords',
    'executiontime',
    'error',
    'timestamp',
    'didyoumean'
  ];
  
  const missingFields = requiredFields.filter(field => !(field in result1));
  
  if (missingFields.length === 0) {
    console.log('✅ All required fields present!');
  } else {
    console.log('❌ Missing fields:', missingFields);
  }
  
  // Verify field types
  console.log('\n=== Type Verification ===');
  console.log(`email: ${typeof result1.email} ${result1.email === null ? '(null)' : ''}`);
  console.log(`result: ${typeof result1.result} (value: "${result1.result}")`);
  console.log(`resultcode: ${typeof result1.resultcode} (value: ${result1.resultcode})`);
  console.log(`subresult: ${typeof result1.subresult} (value: "${result1.subresult}")`);
  console.log(`domain: ${typeof result1.domain} ${result1.domain === null ? '(null)' : ''}`);
  console.log(`mxRecords: ${Array.isArray(result1.mxRecords) ? 'array' : typeof result1.mxRecords} (length: ${result1.mxRecords.length})`);
  console.log(`executiontime: ${typeof result1.executiontime} (value: ${result1.executiontime})`);
  console.log(`error: ${result1.error === null ? 'null' : typeof result1.error}`);
  console.log(`timestamp: ${typeof result1.timestamp} (format: ISO 8601)`);
  console.log(`didyoumean: ${result1.didyoumean === null ? 'null' : typeof result1.didyoumean}`);
  
  // Verify resultcode values
  console.log('\n=== Value Range Verification ===');
  const validResults = ['valid', 'invalid', 'unknown'];
  const validResultCodes = [1, 3, 6];
  
  console.log(`result value "${result1.result}" is valid: ${validResults.includes(result1.result)}`);
  console.log(`resultcode value ${result1.resultcode} is valid: ${validResultCodes.includes(result1.resultcode)}`);
  
  // Check timestamp format
  const timestampRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
  console.log(`timestamp format is ISO 8601: ${timestampRegex.test(result1.timestamp)}`);
  
  console.log('\n✅ Output format verification complete!');
}

testOutputFormat().catch(console.error);
