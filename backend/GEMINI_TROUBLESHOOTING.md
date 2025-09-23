# 🔧 Gemini API Troubleshooting Guide

## Issue: 403 Forbidden Error

You're getting a 403 error which means the API key authentication is failing. Here are the steps to fix it:

### 1. Check Your API Key
Your current API key: `AIzaSyDIdcFprrxzlFFD51BdIFANKKGOT3qvWNc`

### 2. Common Solutions

#### Option A: Get a New API Key
1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Create a new API key
4. Replace the old key in your `.env` file

#### Option B: Verify API Key Permissions
1. Check if your API key has the correct permissions
2. Ensure it's enabled for Generative AI API
3. Make sure there are no usage restrictions

#### Option C: Try Alternative Model
Instead of experimental models, let's use the stable version:

```typescript
// In gemini.ts - Already updated to use stable model
model: 'gemini-1.5-flash' // Instead of 'gemini-2.0-flash-exp'
```

### 3. Test the Fix

#### Step 1: Test API Connectivity
```bash
curl -X GET "http://localhost:3000/api/disease/test-ai" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

#### Step 2: Check Response
You should get:
```json
{
  "success": true,
  "message": "Gemini 1.5 Flash AI is connected and working!",
  "model": "gemini-1.5-flash",
  "apiKeyStatus": "Valid"
}
```

### 4. If Still Not Working

#### Get a Fresh API Key:
1. Visit: https://makersuite.google.com/app/apikey
2. Click "Create API Key"
3. Copy the new key
4. Update your `.env` file:

```env
# Replace with your new API key
GEMINI_API_KEY=your_new_api_key_here
```

#### Alternative: Use Different Project
Sometimes the issue is with the Google Cloud project:
1. Create a new project in Google Cloud Console
2. Enable the Generative AI API
3. Create a new API key in that project

### 5. Environment Variables Check

Make sure your `.env` file is properly loaded:

```typescript
// Add to your controller for debugging
console.log('API Key loaded:', process.env.GEMINI_API_KEY ? 'Yes' : 'No');
console.log('API Key length:', process.env.GEMINI_API_KEY?.length);
```

### 6. Network Issues
If you're behind a corporate firewall:
- Check if `generativelanguage.googleapis.com` is accessible
- Try from a different network

### 7. Quick Fix Commands

#### Update .env with new API key:
```bash
# Replace YOUR_NEW_API_KEY with actual key from Google AI Studio
echo "GEMINI_API_KEY=YOUR_NEW_API_KEY" >> .env
```

#### Restart your server:
```bash
npm run dev
```

#### Test again:
```bash
curl -X GET "http://localhost:3000/api/disease/test-ai" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### 8. Expected Working Response

Once fixed, you should see:
```json
{
  "success": true,
  "message": "Gemini 1.5 Flash AI is connected and working!",
  "aiResponse": "{\"status\": \"connected\", \"model\": \"gemini-1.5-flash\", \"message\": \"AI is working perfectly for crop disease detection\"}",
  "model": "gemini-1.5-flash",
  "apiKeyStatus": "Valid",
  "timestamp": "2024-09-24T..."
}
```

## Most Likely Solution

The issue is that your API key needs to be refreshed. Follow these steps:

1. **Go to Google AI Studio**: https://makersuite.google.com/app/apikey
2. **Create new API key**
3. **Update .env file** with new key
4. **Restart server** 
5. **Test again**

That should resolve the 403 Forbidden error! 🚀