const HF_TOKEN = process.env.HF_TOKEN || process.env.VITE_HF_TOKEN
const ASR_MODEL = 'openai/whisper-large-v3'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  if (!HF_TOKEN) {
    return res.status(500).json({ error: 'HF_TOKEN not configured on server' })
  }

  const audioBuffer = req.body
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
