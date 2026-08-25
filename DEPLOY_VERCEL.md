# Deploy to Vercel - Complete Guide

## Architecture

```
Frontend (React + Vite) → Vercel Edge Functions
├── /api/download-audio.js
├── /api/transcribe.js
└── /api/extract.js
                         ↓
              HuggingFace API (Whisper + Mistral)
```

**No backend server needed!** All API logic runs as serverless functions on Vercel.

## Prerequisites

1. **HuggingFace API Token**
   - Get at: https://huggingface.co/settings/tokens
   - Token should have "Inference" access

2. **Vercel Account**
   - Sign up at: https://vercel.com

3. **Git Repository**
   - Push code to GitHub

## Step 1: Prepare Environment Variables

Create `.env.local` (never commit this):
```
VITE_HF_TOKEN=hf_your_actual_token_here
```

## Step 2: Push to GitHub

```bash
git add .
git commit -m "Add Vercel serverless API routes"
git push origin main
```

## Step 3: Deploy to Vercel

### Option A: Via Vercel Dashboard (Recommended)

1. Go to https://vercel.com
2. Click "Add New..." → "Project"
3. Import your GitHub repository
4. Vercel auto-detects Vite project ✓
5. Set Environment Variables:
   - **Name:** `VITE_HF_TOKEN`
   - **Value:** Your HuggingFace token (starts with `hf_`)
6. Click "Deploy"

### Option B: Via Vercel CLI

```bash
npm install -g vercel
vercel
```

During setup, enter your HuggingFace token when prompted.

## Step 4: Verify Deployment

After deployment completes:
- Frontend: `https://your-project.vercel.app/`
- API: `https://your-project.vercel.app/api/transcribe`

Test the `/api/download-audio` endpoint in browser console:
```javascript
fetch('/api/download-audio', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ url: 'https://your-recording-url.wav' })
}).then(r => r.arrayBuffer()).then(b => console.log('Downloaded:', b.byteLength, 'bytes'))
```

## File Structure

```
transcribe_app/
├── src/                    # React frontend
│   ├── App.jsx
│   ├── components/
│   └── lib/
│       └── hf.js          # Calls /api/* endpoints
├── api/                    # Vercel API routes
│   ├── download-audio.js  # POST /api/download-audio
│   ├── transcribe.js      # POST /api/transcribe
│   ├── extract.js         # POST /api/extract
│   └── package.json       # (not used on Vercel)
├── package.json
├── vite.config.js
├── vercel.json            # Vercel config
├── .env                   # (local only)
└── .env.example          # (share this)
```

## Environment Variables

### Required
- **VITE_HF_TOKEN**: Your HuggingFace API token (for both frontend and backend)

## Troubleshooting

### "HF_TOKEN not configured"
- Verify you set `VITE_HF_TOKEN` in Vercel project settings
- Redeploy after adding the variable

### "API Limit Reached"
- Your HuggingFace free credits are exhausted
- Upgrade plan at: https://huggingface.co/settings/billing

### "Cannot reach API"
- Check network tab in DevTools
- Verify endpoint paths match: `/api/transcribe`, `/api/extract`, `/api/download-audio`

### CORS Errors Gone?
- Yes! The serverless functions run on Vercel's domain, same as frontend
- No more browser CORS restrictions ✓

## Local Development

For testing locally with Vercel API routes:

```bash
npm install -g vercel
vercel dev
```

This simulates Vercel's serverless environment locally (requires `.env` file).

Otherwise, just use:
```bash
npm run dev
```

## Production Checklist

- [ ] HuggingFace token added to Vercel env vars
- [ ] `.env` and `.env.local` in `.gitignore`
- [ ] Repository pushed to GitHub
- [ ] Vercel project connected to GitHub
- [ ] Deployment successful with green checkmark

## Support

- **Vercel Docs**: https://vercel.com/docs
- **HuggingFace Docs**: https://huggingface.co/docs
- **Vite Docs**: https://vitejs.dev
