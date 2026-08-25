const HF_TOKEN = process.env.HF_TOKEN || process.env.VITE_HF_TOKEN
const ASR_MODEL = 'openai/whisper-large-v3'

export const config = {
  api: {
    bodyParser: false,
  },
}

async function getRawBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body
  const chunks = []
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  }
  return Buffer.concat(chunks)
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  if (!HF_TOKEN) {
    return res.status(500).json({ error: 'HF_TOKEN not configured on server' })
  }

  let audioBuffer
  try {
    audioBuffer = await getRawBody(req)
  } catch (err) {
    return res.status(400).json({ error: 'Failed to read audio stream' })
  }

  if (!audioBuffer || audioBuffer.length === 0) {
    return res.status(400).json({ error: 'No audio data provided' })
  }

  try {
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
}
