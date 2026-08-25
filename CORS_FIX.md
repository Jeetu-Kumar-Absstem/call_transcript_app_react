# Transcribe App - CORS Error Fix

## What was fixed?

The CORS error occurred because the frontend was making direct requests to HuggingFace API from the browser, which doesn't allow cross-origin requests. The solution adds a backend proxy that:

1. **Downloads audio** - Backend fetches the URL instead of browser (no CORS issues)
2. **Transcribes** - Backend calls HuggingFace Whisper API with the HF token
3. **Extracts info** - Backend calls HuggingFace Mistral API with the HF token

## Setup Instructions

### 1. Get HuggingFace API Token

1. Go to https://huggingface.co/settings/tokens
2. Click "New token"
3. Name: `transcribe-app`
4. Type: `Read`
5. Copy the token (starts with `hf_`)

### 2. Configure Environment Variables

Create `.env` files for both frontend and backend:

**`.env` (root folder)**
```
VITE_HF_TOKEN=hf_your_actual_token_here
```

**`api/.env`**
```
HF_TOKEN=hf_your_actual_token_here
PORT=3001
```

### 3. Install Dependencies

```bash
npm run setup
```

Or manually:
```bash
npm install
cd api && npm install && cd ..
```

### 4. Run Development Server

```bash
npm run dev
```

This runs both the backend (port 3001) and frontend (port 5173) concurrently.

## Architecture

```
Browser (localhost:5173)
    ↓
Frontend (React + Vite)
    ↓
Backend (Express + Node.js at localhost:3001)
    ↓
HuggingFace API
```

## API Endpoints

The backend exposes these endpoints:

- `POST /api/health` - Health check
- `POST /api/download-audio` - Download audio from URL
- `POST /api/transcribe` - Transcribe audio with Whisper
- `POST /api/extract` - Extract info from transcript with Mistral

## Troubleshooting

### Backend not running?
- Make sure `api/` dependencies are installed: `cd api && npm install`
- Check that port 3001 is not in use
- Backend should show: `✓ Backend running on http://localhost:3001`

### "Cannot reach backend"?
- Make sure you're running `npm run dev` (not just `npm run dev:frontend`)
- Check browser console for errors

### "HF_TOKEN not configured"?
- Set `HF_TOKEN` in `api/.env`
- Restart the backend

### "API Limit Reached"?
- Your HuggingFace account has exhausted free credits
- Upgrade plan at https://huggingface.co/settings/billing

## Next Steps

- Replace `VITE_HF_TOKEN` in `.env` with your actual token
- Run `npm run setup`
- Run `npm run dev`
- Test with a recording URL from TelephonyCloud
