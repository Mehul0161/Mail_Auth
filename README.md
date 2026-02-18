# Email Verification Module

A Node.js module that verifies email addresses using SMTP protocol with typo detection and comprehensive error handling.

## Features

- ✅ Email syntax validation (regex + format checks)
- ✅ DNS MX lookup to find mail servers
- ✅ SMTP connection and mailbox existence verification (RCPT TO command)
- ✅ "Did You Mean?" typo detection using Levenshtein distance algorithm
- ✅ Comprehensive error handling
- ✅ Structured JSON output with detailed information

## Installation

```bash
pnpm install
```

## Quick Start

### Test with Your Own Emails

1. **Add emails to test file:**
   ```bash
   # Edit test-emails.txt and add email addresses (one per line)
   ```

2. **Run the test:**
   ```bash
   pnpm test:emails
   # or
   node test-emails.js
   ```

3. **View results:**
   - Detailed output for each email
   - Full JSON response
   - Summary statistics
   - Typo suggestions

### Example Usage

```javascript
import { verifyEmail } from './src/verifyEmail.js';

const result = await verifyEmail('user@example.com');

console.log(result);
// {
//   email: "user@example.com",
//   result: "valid" | "invalid" | "unknown",
//   resultcode: 1 | 3 | 6,
//   subresult: "mailbox_exists" | "mailbox_does_not_exist" | "greylisted" | ...,
//   domain: "example.com",
//   mxRecords: ["mx1.example.com", "mx2.example.com"],
//   executiontime: 0.123,
//   error: null | "error message",
//   timestamp: "2026-02-13T11:19:37.281Z",
//   didyoumean: null | "user@gmail.com"
// }
```

## Testing

### Run Unit Tests

```bash
# Run all tests
pnpm test

# Watch mode
pnpm test:watch

# Coverage report
pnpm test:coverage
```

**Test Results:** 36/36 tests passing ✅

### Test Categories

- **Syntax Validation** (13 tests)
- **SMTP Response Codes** (5 tests)
- **Typo Detection** (8 tests)
- **DNS Tests** (3 tests)
- **Edge Cases** (2 tests)
- **Levenshtein Algorithm** (5 tests)

## Project Structure

```
emailAuth/
├── src/
│   ├── verifyEmail.js          # Main verification function
│   ├── didYouMean.js           # Typo detection module
│   └── utils/
│       ├── emailValidator.js   # Email syntax validation
│       ├── smtpChecker.js      # SMTP connection & RCPT TO check
│       └── levenshtein.js      # Levenshtein distance algorithm
├── tests/
│   └── verifyEmail.test.js     # Comprehensive test suite
├── test-emails.txt             # Add your test emails here
├── test-emails.js              # Test runner script
└── package.json
```

## Output Format

The module returns a structured object with the following fields:

| Field | Type | Description |
|-------|------|-------------|
| `email` | `string \| null` | The email address being verified |
| `result` | `"valid" \| "invalid" \| "unknown"` | Overall verification result |
| `resultcode` | `1 \| 3 \| 6` | 1=valid, 3=unknown, 6=invalid |
| `subresult` | `string` | Detailed result (mailbox_exists, typo_detected, etc.) |
| `domain` | `string \| null` | Extracted domain name |
| `mxRecords` | `string[]` | Array of MX record hostnames |
| `executiontime` | `number` | Execution time in seconds |
| `error` | `null \| string` | Error message if any |
| `timestamp` | `string` | ISO 8601 timestamp |
| `didyoumean` | `null \| string` | Typo correction suggestion |

## Typo Detection

The module detects common typos in email domains:

- `gmial.com` → `gmail.com`
- `yahooo.com` → `yahoo.com`
- `hotmial.com` → `hotmail.com`
- `outlok.com` → `outlook.com`

Uses Levenshtein distance algorithm with edit distance ≤ 2 for fuzzy matching.

## Requirements Met

### ✅ Part 1: Core Email Verification
- Email syntax validation
- DNS MX lookup
- SMTP mailbox existence check
- Structured result output

### ✅ Part 2: Typo Detection
- `getDidYouMean()` function
- Common typo detection
- Levenshtein distance algorithm
- Integration with verification

### ✅ Part 3: Unit Tests
- 36 comprehensive test cases (exceeds minimum 15+)
- All tests passing
- Good coverage

## Scripts

- `pnpm test` - Run unit tests
- `pnpm test:watch` - Run tests in watch mode
- `pnpm test:coverage` - Generate coverage report
- `pnpm test:emails` - Test with emails from test-emails.txt

## Deployment to AWS Lambda

The module is ready to be deployed as a serverless function.

### 1. Create Zip Package (Windows PowerShell)

Run this command in your project root to create a deployment package:

```powershell
Compress-Archive -Path "src", "package.json", "lambda.js" -DestinationPath "deployment.zip" -Force
```

### 2. Manual Upload to AWS

1.  Create a new Lambda function with **Node.js 20.x**.
2.  Upload the `deployment.zip`.
3.  Set the **Handler** to `lambda.handler`.
4.  Enable **Function URL** (Auth: NONE) to get a public endpoint.

### 3. Testing the Endpoint

Once deployed, the examiner can send a request using any browser:
`https://<your-lambda-url>/?email=test@example.com`


