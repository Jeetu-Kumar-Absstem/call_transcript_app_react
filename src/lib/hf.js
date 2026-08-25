const HF_TOKEN = import.meta.env.VITE_HF_TOKEN
const ASR_MODEL = 'openai/whisper-large-v3'
const LLM_MODEL = 'mistralai/Mistral-7B-Instruct-v0.3'

// ─── Error classifier ────────────────────────────────────────────────────────
export function classifyError(err) {
  const msg = (err?.message || String(err)).toLowerCase()

  if (msg.includes('404') || msg.includes('not found')) {
    return {
      title: 'Audio Not Found (404)',
      body: 'The recording URL returned 404. Make sure the URL is valid, complete, and the file exists on TelephonyCloud.',
    }
  }
  if (
    msg.includes('429') || msg.includes('rate limit') || msg.includes('quota') ||
    msg.includes('payment') || msg.includes('credit') || msg.includes('billing') ||
    msg.includes('exceeded') || msg.includes('limit reached') || msg.includes('insufficient_quota')
  ) {
    return {
      title: '🚫 API Limit Reached',
      body: 'Your HuggingFace API credits are exhausted. Please upgrade your plan or wait for the quota to reset at huggingface.co/settings/billing.',
    }
  }
  if (msg.includes('401') || msg.includes('unauthorized') || msg.includes('invalid token')) {
    return {
      title: 'Invalid Token',
      body: 'The HuggingFace API token is invalid or expired. Check your VITE_HF_TOKEN in the .env file.',
    }
  }
  if (msg.includes('403') || msg.includes('forbidden')) {
    return {
      title: 'Access Denied (403)',
      body: 'Access to the recording or model was denied. Ensure the URL is publicly accessible.',
    }
  }
  if (msg.includes('503') || msg.includes('currently loading') || (msg.includes('loading') && !msg.includes('downloading'))) {
    return {
      title: 'Model Loading (503)',
      body: 'The AI model is cold-starting on HuggingFace servers. Wait 30–60 seconds and try again.',
    }
  }
  if (msg.includes('backend server') || msg.includes('500 downloading')) {
    return {
      title: 'Backend Server Offline',
      body: 'The Express API server on port 3001 is not running. Please run "npm run server" in a separate terminal.',
    }
  }
  if (
    msg.includes('failed to fetch') || msg.includes('networkerror') ||
    msg.includes('cors') || msg.includes('net::') || msg.includes('typeerror: failed')
  ) {
    return {
      title: 'Network / CORS Error',
      body: 'Could not download the audio or connect to API server. Ensure "npm run server" is running.',
    }
  }
  if (msg.includes('413') || msg.includes('payload too large') || msg.includes('too large')) {
    return {
      title: 'File Too Large',
      body: 'The audio file exceeds the size limit. Try a shorter recording.',
    }
  }
  if (msg.includes('no speech') || msg.includes('empty transcript')) {
    return {
      title: 'No Speech Detected',
      body: 'Whisper did not detect any speech in the audio. Check that the recording contains spoken audio.',
    }
  }
  return {
    title: 'Unexpected Error',
    body: err?.message || String(err),
  }
}

// ─── Step 1: Download audio ──────────────────────────────────────────────────
export async function downloadAudio(url) {
  const cleanUrl = url.trim()
  let response

  try {
    response = await fetch('/api/download-audio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: cleanUrl }),
    })
  } catch (e) {
    console.warn('Backend API connection failed, attempting direct fetch fallback...', e)
  }

  if (response && response.ok) {
    return await response.arrayBuffer()
  }

  if (response && response.status === 404) {
    throw new Error('404 not found')
  }
  if (response && response.status === 403) {
    throw new Error('403 forbidden')
  }

  // Fallback: Direct browser fetch if backend API is not running or returned 500
  try {
    const directRes = await fetch(cleanUrl)
    if (directRes.ok) {
      return await directRes.arrayBuffer()
    }
    if (directRes.status === 404) throw new Error('404 not found')
    if (directRes.status === 403) throw new Error('403 forbidden')
  } catch (directErr) {
    if (directErr.message === '404 not found' || directErr.message === '403 forbidden') {
      throw directErr
    }
  }

  if (!response) {
    throw new Error('backend server offline')
  }
  throw new Error(`HTTP ${response.status} downloading audio`)
}

// ─── Step 2: Transcribe via Whisper large-v3 ─────────────────────────────────
export async function transcribeAudio(audioBuffer) {
  let res
  try {
    res = await fetch('/api/transcribe', {
      method: 'POST',
      headers: { 'Content-Type': 'audio/wav' },
      body: audioBuffer,
    })
  } catch (e) {
    throw new Error('Network error calling Whisper API: ' + e.message)
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '')
    if (res.status === 429 || /quota|exceeded|credit/i.test(body))
      throw new Error('429 rate limit exceeded quota credit')
    if (res.status === 401) throw new Error('401 unauthorized invalid token')
    if (res.status === 503) throw new Error('503 loading')
    throw new Error(`HTTP ${res.status}: ${body.slice(0, 200)}`)
  }

  const data = await res.json()

  if (data.error) {
    if (/loading/i.test(data.error)) throw new Error('503 loading')
    if (/quota|credit|limit/i.test(data.error)) throw new Error('429 quota exceeded')
    throw new Error(data.error)
  }

  const transcript = (data.transcript || '').trim()
  if (!transcript) throw new Error('Empty transcript — no speech detected')
  return transcript
}

// ─── Step 3: Extract via Mistral 7B ──────────────────────────────────────────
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

export async function extractInfo(transcript) {
  let res
  try {
    res = await fetch('/api/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript }),
    })
  } catch (e) {
    throw new Error('Network error calling Mistral API: ' + e.message)
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '')
    if (res.status === 429 || /quota|credit/i.test(body))
      throw new Error('429 quota exceeded')
    if (res.status === 401) throw new Error('401 unauthorized')
    if (res.status === 503) throw new Error('503 loading')
    console.warn('LLM API error:', res.status, body)
    return null // LLM failure is non-fatal
  }

  const data = await res.json()

  if (data.error) {
    if (/quota|credit|limit/i.test(data.error)) throw new Error('429 quota exceeded')
    console.warn('LLM returned error:', data.error)
    return null
  }

  return data.info || null
}
