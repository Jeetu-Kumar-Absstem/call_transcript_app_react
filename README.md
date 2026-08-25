# ABSSTEM Call Intelligence - Transcription App

AI-powered transcription and call analysis for sales calls. Transcribes with Whisper and extracts structured intelligence with Mistral.

## ✨ Features

- 🎤 **Transcribe** - Convert audio to text with OpenAI Whisper Large-v3
- 🧠 **Extract** - Pull customer info, requirements, and commercial intent with Mistral 7B
- ⚡ **Instant Deployment** - Deploy to Vercel with one click (no backend needed)
- 🔐 **Secure** - Runs on Vercel serverless functions, all API calls encrypted

## 🚀 Quick Start

### Local Development

1. **Clone and install:**
   ```bash
   npm install
   ```

2. **Set up .env:**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and add your HuggingFace token:
   ```
   VITE_HF_TOKEN=hf_your_token_here
   ```

   Get a token at: https://huggingface.co/settings/tokens

3. **Run dev server:**
   ```bash
   npm run dev
   ```
   
4. **Open:** http://localhost:5175

### Deploy to Vercel

See [DEPLOY_VERCEL.md](./DEPLOY_VERCEL.md) for complete deployment guide.

**TL;DR:**
```bash
vercel
# or: Connect GitHub repo to https://vercel.com
```

Set env var `VITE_HF_TOKEN` in Vercel project settings.

## 📁 Project Structure

```
src/
  ├── App.jsx              # Main React component
  ├── components/
  │   ├── Header.jsx
  │   ├── ErrorBanner.jsx
  │   ├── ProcessingPanel.jsx
  │   └── ResultsPanel.jsx
  └── lib/
      └── hf.js            # API client (calls /api/* endpoints)

api/                        # Vercel serverless functions
  ├── download-audio.js    # Download audio from URL
  ├── transcribe.js        # Transcribe with Whisper
  └── extract.js           # Extract info with Mistral
```

## 🔧 API Endpoints

All endpoints are serverless functions deployed to Vercel:

### `POST /api/download-audio`
Downloads audio from a URL (bypasses CORS).

**Request:**
```json
{ "url": "https://telephonycloud.co.in/recordings/..." }
```

**Response:** Audio buffer (WAV format)

### `POST /api/transcribe`
Transcribes audio with Whisper.

**Request:** Raw audio buffer with header `Content-Type: audio/wav`

**Response:**
```json
{ "transcript": "Hello, this is a sales call..." }
```

### `POST /api/extract`
Extracts structured info from transcript with Mistral.

**Request:**
```json
{ "transcript": "Full transcript text here..." }
```

**Response:**
```json
{
  "info": {
    "customer": { "name": "...", "company": "...", "location": "..." },
    "requirement": { "gas": "...", "plant_type": "...", ... },
    "commercial": { "budget": "...", "timeline": "...", ... },
    ...
  }
}
```

## ⚙️ Configuration

### Environment Variables

**Frontend (`VITE_*` prefix required):**
- `VITE_HF_TOKEN` - HuggingFace API token (required)

**Both frontend and API use the same token.**

### Models

Hardcoded in `api/*.js`:
- **ASR**: `openai/whisper-large-v3`
- **LLM**: `mistralai/Mistral-7B-Instruct-v0.3`

Change `ASR_MODEL` and `LLM_MODEL` in respective files to use different models.

## 🆘 Troubleshooting

### "HF_TOKEN not configured"
- Add `VITE_HF_TOKEN` to `.env` file (local)
- Add `VITE_HF_TOKEN` to Vercel env vars (production)

### "API Limit Reached"
- Your HuggingFace account free credits are exhausted
- Upgrade at: https://huggingface.co/settings/billing

### CORS Error (local only)
- If you see CORS errors when running `npm run dev`:
  - Make sure you're calling `/api/*` endpoints, not external URLs
  - The frontend should request: `fetch('/api/transcribe', ...)`
  - NOT: `fetch('http://example.com/api/...')`

### Model Taking Too Long
- First run is slow (cold start on HuggingFace)
- Subsequent runs are faster (models stay warm)
- Wait 30-60 seconds on first try

## 📊 How It Works

```
User pastes recording URL
        ↓
[Download] Download audio from URL (backend)
        ↓
[Transcribe] Send to Whisper (OpenAI)
        ↓
[Extract] Parse transcript with Mistral (Anthropic)
        ↓
Display results (customer info, requirements, commercial intent)
```

## 📝 License

MIT

## 🤝 Contributing

Contributions welcome! Please submit PRs to improve transcription accuracy or extraction logic.

## 📧 Support

For issues or questions, open a GitHub issue.
