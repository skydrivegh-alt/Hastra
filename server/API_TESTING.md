# HastraPay API Testing Guide

This guide provides comprehensive instructions for testing all payment and verification APIs in sandbox/test mode.

## Table of Contents

1. [Environment Setup](#environment-setup)
2. [Stripe Testing](#stripe-testing)
3. [Paystack Testing](#paystack-testing)
4. [SEON Fraud Detection Testing](#seon-fraud-detection-testing)
5. [SmileID Verification Testing](#smileid-verification-testing)
6. [Twilio SMS Testing](#twilio-sms-testing)
7. [Webhook Testing](#webhook-testing)
8. [Integration Tests](#integration-tests)

---

## Environment Setup

### Enable Test Mode

Set the following in your `.env` file:

```bash
# Enable test/sandbox mode for all APIs
USE_TEST_APIS=true
ENABLE_FRAUD_DETECTION=true
ENABLE_ID_VERIFICATION=true
```

### Required API Keys

```bash
# Stripe Test Keys (from Stripe Dashboard > Developers > API Keys)
STRIPE_TEST_SECRET_KEY=sk_test_...
STRIPE_TEST_WEBHOOK_SECRET=whsec_...

# Paystack Test Keys (from Paystack Dashboard > Settings > API & Webhooks)
PAYSTACK_TEST_SECRET_KEY=sk_test_...
PAYSTACK_TEST_PUBLIC_KEY=pk_test_...

# SEON (from SEON Dashboard > Integration)
SEON_API_KEY=your_seon_api_key
SEON_LICENSE_KEY=your_seon_license_key

# SmileID (from SmileID Partner Portal)
SMILE_ID_API_KEY=your_smile_id_api_key
SMILE_ID_PARTNER_ID=your_partner_id
SMILE_ID_ENVIRONMENT=sandbox

# Twilio Test (from Twilio Console)
TWILIO_TEST_SID=your_test_sid
TWILIO_TEST_AUTH_TOKEN=your_test_auth_token
TWILIO_TEST_PHONE=+15005550006
```

---

## Stripe Testing

### Test Card Numbers

Use these card numbers in test mode:

#### Successful Payments

| Card Type | Number | CVC | Expiry |
|-----------|--------|-----|--------|
| Visa | `4242424242424242` | Any 3 digits | Any future date |
| Visa (Debit) | `4000056655665556` | Any 3 digits | Any future date |
| Mastercard | `5555555555554444` | Any 3 digits | Any future date |
| American Express | `378282246310005` | Any 4 digits | Any future date |

#### Declined Cards

| Scenario | Card Number |
|----------|-------------|
| Generic decline | `4000000000000002` |
| Insufficient funds | `4000000000009995` |
| Lost card | `4000000000009987` |
| Stolen card | `4000000000009979` |
| Expired card | `4000000000000069` |
| Incorrect CVC | `4000000000000127` |
| Processing error | `4000000000000119` |

#### 3D Secure Cards

| Scenario | Card Number |
|----------|-------------|
| Requires authentication | `4000002760003184` |
| Always authenticates | `4000002500003155` |

### Testing Diaspora Transfers

```bash
# Create a payment intent
curl -X POST http://localhost:5000/api/diaspora/send-money \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 50,
    "recipientPhone": "+233241234567"
  }'
```

### Stripe Webhook Testing

Use Stripe CLI to forward webhooks locally:

```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe

# Login to Stripe
stripe login

# Forward webhooks to local server
stripe listen --forward-to localhost:5000/api/webhooks/stripe

# In another terminal, trigger test events
stripe trigger payment_intent.succeeded
stripe trigger payment_intent.payment_failed
```

---

## Paystack Testing

### Test Mobile Money Numbers

#### Successful Transfers (Ghana)

| Network | Test Number |
|---------|-------------|
| MTN | `0551234567` |
| Vodafone | `0501234567` |
| AirtelTigo | `0261234567` |
| Telecel | `0271234567` |

#### Failed Transfers

| Scenario | Test Number |
|----------|-------------|
| Insufficient balance | `0559999999` |
| Invalid number | `0550000000` |
| Network error | `0551111111` |

### Testing Local MoMo Transfers

```bash
# Send MoMo transfer
curl -X POST http://localhost:5000/api/local/momo-transfer \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "recipientPhone": "0551234567",
    "amount": 100,
    "network": "mtn"
  }'
```

### Testing Airtime Purchase

```bash
# Buy airtime
curl -X POST http://localhost:5000/api/local/buy-airtime \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "0551234567",
    "amount": 10,
    "network": "mtn"
  }'
```

### Paystack Webhook Testing

```bash
# Simulate transfer.success webhook
curl -X POST http://localhost:5000/api/webhooks/paystack \
  -H "Content-Type: application/json" \
  -H "x-paystack-signature: YOUR_COMPUTED_SIGNATURE" \
  -d '{
    "event": "transfer.success",
    "data": {
      "id": 12345,
      "reference": "HSP_MOMO_1234567890",
      "amount": 10000,
      "status": "success"
    }
  }'
```

---

## SEON Fraud Detection Testing

### Test Patterns

In test mode, SEON returns mock responses based on these patterns:

#### Transaction Amount Triggers

| Amount Range | Risk Level | Action |
|--------------|------------|--------|
| < $5,000 | Low | Allow |
| $5,000 - $9,999 | Medium | Review |
| ≥ $10,000 | High | Block |

#### Email Triggers

| Pattern | Effect |
|---------|--------|
| `*fraud*` | High risk, blocked |
| `*review*` | Medium risk, review |
| Normal email | Low risk, allowed |

### Testing Fraud Checks

```bash
# Check email risk
curl -X POST http://localhost:5000/api/fraud/check-email \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@gmail.com"
  }'

# Check transaction fraud (low risk)
curl -X POST http://localhost:5000/api/fraud/check-transaction \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 100,
    "currency": "GHS",
    "transactionType": "transfer"
  }'

# Check transaction fraud (high risk - will be blocked)
curl -X POST http://localhost:5000/api/fraud/check-transaction \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 10000,
    "currency": "USD",
    "transactionType": "transfer"
  }'
```

---

## SmileID Verification Testing

### Test ID Numbers

| ID Number | Result |
|-----------|--------|
| `GHA-123456789-0` | Success (exact match) |
| `000000000000` | Failure (invalid format) |
| `GHA-999999999-9` | Failure (not found) |
| `REVIEW123456789` | Pending (manual review) |

### Testing ID Verification

```bash
# Submit ID verification
curl -X POST http://localhost:5000/api/fraud/verify-id \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "idType": "ghana_card",
    "idNumber": "GHA-123456789-0",
    "firstName": "John",
    "lastName": "Doe",
    "dob": "1990-01-15"
  }'

# Check verification status
curl -X GET http://localhost:5000/api/fraud/verification-status/JOB_ID_HERE \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Get all my verifications
curl -X GET http://localhost:5000/api/fraud/my-verifications \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Testing Biometric KYC

```bash
# Submit biometric verification
curl -X POST http://localhost:5000/api/fraud/verify-biometric \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "selfieImage": "BASE64_ENCODED_IMAGE",
    "idImage": "BASE64_ENCODED_IMAGE",
    "idType": "ghana_card",
    "idNumber": "GHA-123456789-0"
  }'
```

### SmileID Webhook Testing

```bash
# Simulate successful verification webhook
curl -X POST http://localhost:5000/api/webhooks/smileid \
  -H "Content-Type: application/json" \
  -d '{
    "ResultCode": "1012",
    "ResultText": "Exact Match",
    "ConfidenceValue": 95,
    "partner_params": {
      "job_id": "test_job_123",
      "user_id": "1",
      "job_type": 5
    }
  }'
```

---

## Twilio SMS Testing

### Magic Test Numbers

| Number | Behavior |
|--------|----------|
| `+15005550006` | Valid, message sent |
| `+15005550001` | Invalid number |
| `+15005550002` | Cannot route |
| `+15005550004` | Blacklisted |

### Testing SMS

SMS messages are sent automatically during:
- Money received notifications
- Pending transfer alerts
- KYC verification results
- OTP verification

In test mode with `USE_TEST_APIS=true`, SMS messages are logged but not sent unless using Twilio test credentials.

---

## Webhook Testing

### Local Webhook Testing with ngrok

```bash
# Install ngrok
brew install ngrok

# Start ngrok tunnel
ngrok http 5000

# Use the ngrok URL for webhook endpoints:
# https://YOUR-NGROK-ID.ngrok.io/api/webhooks/stripe
# https://YOUR-NGROK-ID.ngrok.io/api/webhooks/paystack
# https://YOUR-NGROK-ID.ngrok.io/api/webhooks/smileid
# https://YOUR-NGROK-ID.ngrok.io/api/webhooks/seon
```

### Webhook Signature Verification

All webhooks verify signatures in production. In test mode, signature verification is more lenient but still recommended.

```javascript
// Example: Computing Paystack webhook signature
const crypto = require('crypto');
const secret = process.env.PAYSTACK_SECRET_KEY;
const hash = crypto.createHmac('sha512', secret)
  .update(JSON.stringify(payload))
  .digest('hex');
```

---

## Integration Tests

### Complete Diaspora Transfer Flow

1. **Create diaspora user and login**
2. **Get exchange rate**
3. **Create payment intent** (uses test card)
4. **Confirm payment** (Stripe processes)
5. **Receive webhook** (payment_intent.succeeded)
6. **Verify transfer completed**

### Complete Local MoMo Flow

1. **Create local user and login**
2. **Complete KYC verification**
3. **Fund wallet** (test mode: direct balance update)
4. **Send MoMo transfer** (uses test number)
5. **Receive webhook** (transfer.success)
6. **Verify transaction history**

### Example Integration Test

```bash
#!/bin/bash
# test_diaspora_flow.sh

API_URL="http://localhost:5000/api"

# 1. Register diaspora user
echo "Registering user..."
REGISTER_RESPONSE=$(curl -s -X POST $API_URL/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Diaspora User",
    "email": "test_diaspora@example.com",
    "password": "TestPassword123!",
    "userType": "diaspora",
    "city": "New York"
  }')
echo $REGISTER_RESPONSE

# 2. Login
echo "Logging in..."
LOGIN_RESPONSE=$(curl -s -X POST $API_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test_diaspora@example.com",
    "password": "TestPassword123!"
  }')
TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.token')
echo "Token: $TOKEN"

# 3. Get exchange rate
echo "Getting exchange rate..."
curl -s $API_URL/exchange-rate

# 4. Send money
echo "Sending money..."
curl -s -X POST $API_URL/diaspora/send-money \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 50,
    "recipientPhone": "+233551234567"
  }'

echo "Test complete!"
```

---

## Troubleshooting

### Common Issues

1. **Webhook signature mismatch**
   - Ensure you're using the correct webhook secret
   - Check that the request body is exactly as received (no JSON parsing)

2. **API key errors**
   - Verify `USE_TEST_APIS=true` is set
   - Ensure test keys are being used, not live keys

3. **SmileID verification fails**
   - Check `SMILE_ID_ENVIRONMENT=sandbox`
   - Verify partner ID and API key are correct

4. **SEON returns errors**
   - Verify API key is correct
   - Check SEON dashboard for rate limits

### Debug Mode

Enable verbose logging:

```bash
LOG_LEVEL=debug npm run dev
```

### Test Data Cleanup

```sql
-- Clean up test transactions
DELETE FROM transactions WHERE metadata->>'test' = 'true';

-- Clean up test verification jobs
DELETE FROM verification_jobs WHERE job_id LIKE 'test_%';

-- Clean up test fraud checks
DELETE FROM fraud_checks WHERE metadata->>'test' = 'true';
```

---

## Security Notes

⚠️ **Never use test API keys in production!**

- Test keys have different prefixes (`sk_test_` vs `sk_live_`)
- Always verify `USE_TEST_APIS` is `false` in production
- Test webhooks signatures are less strict

---

## Support

For API-specific questions:

- **Stripe**: https://stripe.com/docs/testing
- **Paystack**: https://paystack.com/docs/testing
- **SEON**: https://docs.seon.io/testing
- **SmileID**: https://docs.smileidentity.com/sandbox
- **Twilio**: https://www.twilio.com/docs/usage/api/testing
