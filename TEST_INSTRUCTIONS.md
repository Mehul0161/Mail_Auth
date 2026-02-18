# How to Test Email Verification

## Quick Test with Your Own Emails

### Step 1: Add Emails to Test File

Open `test-emails.txt` and add email addresses (one per line):

```
# Example format:
test@example.com
user@gmail.com
invalid-email
user@gmial.com

# Add your test emails here:
your-email@domain.com
another@test.com
```

**Note:** 
- Lines starting with `#` are comments (ignored)
- Empty lines are ignored
- One email per line

### Step 2: Run the Test

Run one of these commands:

```bash
# Option 1: Using npm script
pnpm test:emails

# Option 2: Direct node command
node test-emails.js
```

### Step 3: View Results

The script will:
- ✅ Test each email address
- ✅ Show detailed results for each email
- ✅ Display full JSON output
- ✅ Show summary statistics
- ✅ Highlight typos detected

## Example Output

```
================================================================================
Email Verification Module - Test Runner
================================================================================

Found 3 email(s) to test:

  1. test@example.com
  2. user@gmial.com
  3. invalid-email

================================================================================
Testing emails...
================================================================================

[1/3] Testing: test@example.com
--------------------------------------------------------------------------------
Status: ⚠️  UNKNOWN
Result: unknown (code: 3)
Subresult: connection_error
Domain: example.com
MX Records: mx1.example.com, mx2.example.com
Execution Time: 0.123s
Timestamp: 2026-02-13T11:19:37.281Z

Full JSON Output:
{
  "email": "test@example.com",
  "result": "unknown",
  "resultcode": 3,
  "subresult": "connection_error",
  ...
}

[2/3] Testing: user@gmial.com
--------------------------------------------------------------------------------
Status: ⚠️  UNKNOWN
Result: unknown (code: 3)
Subresult: dns_error
Domain: gmial.com
💡 Did you mean: user@gmail.com
...
```

## What Gets Tested?

For each email, the module checks:

1. **Syntax Validation** - Email format validation
2. **DNS MX Lookup** - Mail server lookup
3. **SMTP Verification** - Mailbox existence check
4. **Typo Detection** - Suggests corrections for common typos

## Output Fields Explained

- **Status**: ✅ VALID, ❌ INVALID, or ⚠️ UNKNOWN
- **Result**: Overall verification result
- **Resultcode**: 1 (valid), 3 (unknown), 6 (invalid)
- **Subresult**: Detailed reason (mailbox_exists, typo_detected, etc.)
- **Domain**: Extracted domain name
- **MX Records**: Mail server addresses
- **Execution Time**: How long verification took
- **Did You Mean**: Typo correction suggestion (if any)
- **Error**: Error message (if any)
- **Timestamp**: When verification was performed

## Tips

- **Valid emails**: Use real email addresses to test SMTP verification
- **Invalid emails**: Test with malformed addresses to see syntax validation
- **Typo testing**: Try `user@gmial.com`, `user@yahooo.com`, etc.
- **Network required**: SMTP checks require internet connection

## Troubleshooting

- **"No emails found"**: Make sure `test-emails.txt` exists and has email addresses
- **Connection errors**: Normal for emails without valid MX records or SMTP servers
- **Slow tests**: SMTP verification can take a few seconds per email
