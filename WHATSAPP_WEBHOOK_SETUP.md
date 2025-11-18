# WhatsApp Business API Webhook Setup Guide

## Overview
This guide explains how to set up WhatsApp Business API webhooks to receive real-time notifications about message statuses, delivery confirmations, and incoming messages.

## Webhook Configuration

### 1. Webhook Endpoint Details

**Production Callback URL:**
```
https://creatorzai.vercel.app/api/social/webhook/whatsapp
```

**For Testing (Preview Environment):**
```
https://content-genius-103.preview.emergentagent.com/api/social/webhook/whatsapp
```

**Verify Token:**
```
CREATORZAI_META_2025_SECRET_TOKEN
```

⚠️ **Important:** This verify token is stored as `META_WEBHOOK_VERIFY_TOKEN` in your backend `.env` file.

---

## Setup Steps

### Step 1: Configure Webhook in Meta Business Suite

1. Go to [Meta for Developers](https://developers.facebook.com/)
2. Select your app
3. Navigate to **WhatsApp** > **Configuration**
4. Find the **Webhook** section
5. Click **Edit**

### Step 2: Enter Webhook Details

**Callback URL:** Enter one of the URLs above (use production URL for Vercel deployment)

**Verify Token:** `CREATORZAI_META_2025_SECRET_TOKEN`

### Step 3: Subscribe to Webhook Fields

Select the following webhook fields to receive events:
- ✅ **messages** - Receive incoming messages
- ✅ **message_status** - Get delivery, read, and sent confirmations
- ✅ **message_template_status_update** - Template approval/rejection notifications

### Step 4: Verify the Webhook

Click **Verify and Save**. Meta will:
1. Send a GET request to your webhook URL
2. Include the verify token you configured
3. Expect your server to return the challenge value

Our backend handles this automatically at the `/api/social/webhook/whatsapp` endpoint (GET method).

---

## How It Works

### Webhook Verification (GET Request)

When you click "Verify and Save", Meta sends:
```
GET /api/social/webhook/whatsapp?hub.mode=subscribe&hub.challenge=123456789&hub.verify_token=CREATORZAI_META_2025_SECRET_TOKEN
```

Our backend:
1. Checks that `hub.mode` = "subscribe"
2. Verifies that `hub.verify_token` matches `META_WEBHOOK_VERIFY_TOKEN`
3. Returns the `hub.challenge` value to complete verification

### Receiving Events (POST Request)

After verification, Meta sends real-time events:

**Message Status Events:**
```json
{
  "object": "whatsapp_business_account",
  "entry": [{
    "changes": [{
      "value": {
        "statuses": [{
          "id": "wamid.xxx",
          "status": "delivered",
          "timestamp": "1234567890"
        }]
      }
    }]
  }]
}
```

**Incoming Message Events:**
```json
{
  "object": "whatsapp_business_account",
  "entry": [{
    "changes": [{
      "value": {
        "messages": [{
          "from": "1234567890",
          "id": "wamid.xxx",
          "timestamp": "1234567890",
          "text": {
            "body": "Hello"
          },
          "type": "text"
        }]
      }
    }]
  }]
}
```

---

## What Our Backend Does

### 1. Stores Incoming Messages
```python
# Saved to MongoDB collection: whatsapp_messages
{
  "message_id": "wamid.xxx",
  "from": "1234567890",
  "timestamp": "1234567890",
  "type": "text",
  "text": "Hello",
  "received_at": "2025-01-XX..."
}
```

### 2. Updates Post Delivery Status
```python
# Updates posts collection with delivery status
{
  "platform_message_id": "wamid.xxx",
  "delivery_status": "delivered",  # or "sent", "read", "failed"
  "status_updated_at": "2025-01-XX..."
}
```

---

## Testing the Webhook

### Test Verification (Manual)

```bash
curl "https://creatorzai.vercel.app/api/social/webhook/whatsapp?hub.mode=subscribe&hub.challenge=test123&hub.verify_token=CREATORZAI_META_2025_SECRET_TOKEN"
```

**Expected Response:** `test123`

### Test Event Handling (Manual)

```bash
curl -X POST https://creatorzai.vercel.app/api/social/webhook/whatsapp \
  -H "Content-Type: application/json" \
  -d '{
    "object": "whatsapp_business_account",
    "entry": [{
      "changes": [{
        "value": {
          "messages": [{
            "from": "1234567890",
            "id": "wamid.test",
            "timestamp": "1234567890",
            "text": {"body": "Test message"},
            "type": "text"
          }]
        }
      }]
    }]
  }'
```

**Expected Response:** `{"status": "success"}`

---

## Security Considerations

1. **Verify Token Security:**
   - The verify token is stored securely in environment variables
   - Never expose it in client-side code
   - Change it if compromised

2. **Webhook Signature Validation:**
   - Meta signs webhook requests with `X-Hub-Signature-256` header
   - Consider adding signature validation for production

3. **HTTPS Required:**
   - Meta only sends webhooks to HTTPS endpoints
   - Local testing requires tunneling (ngrok, etc.)

---

## Troubleshooting

### "Verification Failed"
- Check that `META_WEBHOOK_VERIFY_TOKEN` in `.env` matches exactly
- Ensure the backend is running and accessible
- Verify HTTPS is working

### "Not Receiving Events"
- Check webhook subscriptions are enabled
- Verify the phone number ID is correct
- Check backend logs: `tail -f /var/log/supervisor/backend.err.log`

### "Events Received but Not Processing"
- Check MongoDB connection
- Review error logs for exceptions
- Ensure database collections exist

---

## Environment Variables Required

```bash
# In /app/backend/.env
WHATSAPP_ACCESS_TOKEN=EAA...
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id
META_WEBHOOK_VERIFY_TOKEN=CREATORZAI_META_2025_SECRET_TOKEN
```

---

## Next Steps

After webhook setup:
1. ✅ Verify webhook is receiving events
2. ✅ Test message delivery tracking
3. ✅ Implement automated responses (if needed)
4. ✅ Monitor webhook logs for issues

---

## Support

For issues with webhook setup:
- Check Meta's [WhatsApp Business API Documentation](https://developers.facebook.com/docs/whatsapp/cloud-api/webhooks)
- Review backend logs for detailed error messages
- Test webhook verification manually with curl

---

**Last Updated:** January 2025
**Webhook Version:** WhatsApp Business Cloud API v18.0
