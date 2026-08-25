import 'dotenv/config'
import express from 'express'
import cors from 'cors'

const app = express()
const PORT = process.env.PORT || 3001

const HF_TOKEN = process.env.HF_TOKEN || process.env.VITE_HF_TOKEN
const ASR_MODEL = 'openai/whisper-large-v3'
const LLM_MODEL = 'mistralai/Mistral-7B-Instruct-v0.3'

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(cors())
app.use(express.json({ limit: '50mb' }))
app.use(express.raw({ type: 'audio/wav', limit: '50mb' }))

// ─── Health check ────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', version: '1.0.0' })
})

// ─── Download audio ──────────────────────────────────────────────────────────
app.post('/api/download-audio', async (req, res) => {
  const { url } = req.body

  if (!url) {
    return res.status(400).json({ error: 'URL is required' })
  }

  try {
    const cleanUrl = url.trim()
    const response = await fetch(cleanUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': '*/*',
        'Accept-Language': 'en-US,en;q=0.9',
        'Referer': 'https://telephonycloud.co.in/',
      },
    })
    if (!response.ok) {
      const status = response.status
      if (status === 404) return res.status(404).json({ error: '404 not found' })
      if (status === 403) return res.status(403).json({ error: '403 forbidden' })
      return res.status(status).json({ error: `HTTP ${status}` })
    }

    const buffer = await response.arrayBuffer()
    res.setHeader('Content-Type', response.headers.get('content-type') || 'audio/wav')
    res.send(Buffer.from(buffer))
  } catch (error) {
    console.error('Download error:', error.message)
    res.status(500).json({ error: 'Failed to fetch audio: ' + error.message })
  }
})

// ─── Transcribe audio ────────────────────────────────────────────────────────
app.post('/api/transcribe', async (req, res) => {
  if (!HF_TOKEN) {
    return res.status(500).json({ error: 'HF_TOKEN not configured on server' })
  }

  const audioBuffer = req.body
  if (!audioBuffer || audioBuffer.length === 0) {
    return res.status(400).json({ error: 'No audio data provided' })
  }

  const blob = new Blob([audioBuffer], { type: 'audio/wav' })

  try {
    const formData = new FormData()
    formData.append('data', blob)

    const response = await fetch(
      `https://router.huggingface.co/hf-inference/models/${ASR_MODEL}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${HF_TOKEN}`,
          'Content-Type': 'audio/wav',
        },
        body: audioBuffer,
      }
    )

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      if (response.status === 429 || /quota|exceeded|credit/i.test(body)) {
        return res.status(429).json({ error: '429 rate limit exceeded quota credit' })
      }
      if (response.status === 401) {
        return res.status(401).json({ error: '401 unauthorized invalid token' })
      }
      if (response.status === 503) {
        return res.status(503).json({ error: '503 loading' })
      }
      return res.status(response.status).json({ error: `HTTP ${response.status}: ${body.slice(0, 200)}` })
    }

    const data = await response.json()

    if (data.error) {
      if (/loading/i.test(data.error)) {
        return res.status(503).json({ error: '503 loading' })
      }
      if (/quota|credit|limit/i.test(data.error)) {
        return res.status(429).json({ error: '429 quota exceeded' })
      }
      return res.status(400).json({ error: data.error })
    }

    const transcript = (data.text || '').trim()
    if (!transcript) {
      return res.status(400).json({ error: 'Empty transcript — no speech detected' })
    }

    res.json({ transcript })
  } catch (error) {
    console.error('Transcription error:', error.message)
    res.status(500).json({ error: 'Network error calling Whisper API: ' + error.message })
  }
})

// ─── Extract info via Mistral ────────────────────────────────────────────────
const EXTRACTION_PROMPT = (transcript) => `<s>[INST] You are an AI assistant for ABSSTEM Technologies, which sells nitrogen plants, oxygen plants, and gas generation systems.

Below is a raw transcript of a sales call. It may be in Hindi, English, or Hinglish (mixed).

Extract structured information and return ONLY a valid JSON object. No explanation outside the JSON. If a field is not mentioned, set it to null.

Transcript:
${transcript}

Return exactly this JSON:
{
  "customer": { "name": null, "company": null, "location": null },
  "requirement": { "gas": null, "plant_type": null, "application": null, "capacity": null, "capacity_unit": null, "purity": null, "pressure": null },
  "existing_setup": { "current_source": null, "consumption": null },
  "commercial": { "budget": null, "timeline": null, "purchase_intent": null },
  "follow_up": { "required": false, "next_action": null },
  "summary": null
} [/INST]`

app.post('/api/extract', async (req, res) => {
  if (!HF_TOKEN) {
    return res.status(500).json({ error: 'HF_TOKEN not configured on server' })
  }

  const { transcript } = req.body
  if (!transcript) {
    return res.status(400).json({ error: 'Transcript is required' })
  }

  try {
    const response = await fetch(
      `https://router.huggingface.co/hf-inference/models/${LLM_MODEL}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${HF_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: EXTRACTION_PROMPT(transcript),
          parameters: { max_new_tokens: 600, temperature: 0.1, return_full_text: false },
        }),
      }
    )

    if (!response.ok) {
      const body = await response.text().catch(() => '')
      if (response.status === 429 || /quota|credit/i.test(body)) {
        return res.status(429).json({ error: '429 quota exceeded' })
      }
      if (response.status === 401) {
        return res.status(401).json({ error: '401 unauthorized' })
      }
      if (response.status === 503) {
        return res.status(503).json({ error: '503 loading' })
      }
      console.warn('LLM API error:', response.status, body)
      return res.status(response.status).json({ error: body })
    }

    const data = await response.json()
    const raw = Array.isArray(data)
      ? data[0]?.generated_text || ''
      : data.generated_text || ''

    if (data.error) {
      if (/quota|credit|limit/i.test(data.error)) {
        return res.status(429).json({ error: '429 quota exceeded' })
      }
      console.warn('LLM returned error:', data.error)
      return res.status(400).json({ error: data.error })
    }

    try {
      const start = raw.indexOf('{')
      const end = raw.lastIndexOf('}') + 1
      if (start === -1 || end === 0) {
        return res.status(400).json({ error: 'no JSON block found' })
      }
      const parsed = JSON.parse(raw.slice(start, end))
      res.json({ info: parsed })
    } catch (parseErr) {
      console.error('JSON parse error:', parseErr.message)
      return res.status(400).json({ error: 'Failed to parse LLM response: ' + parseErr.message })
    }
  } catch (error) {
    console.error('Extraction error:', error.message)
    res.status(500).json({ error: 'Network error calling Mistral API: ' + error.message })
  }
})

// ─── Start server ────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✓ Backend running on http://localhost:${PORT}`)
  console.log(`  HF_TOKEN: ${HF_TOKEN ? '✓ configured' : '✗ NOT SET'}`)
})
