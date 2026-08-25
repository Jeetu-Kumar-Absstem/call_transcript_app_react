const HF_TOKEN = import.meta.env.VITE_HF_TOKEN
const ASR_MODEL = 'openai/whisper-large-v3'
const LLM_MODEL = 'mistralai/Mistral-7B-Instruct-v0.3'

// ─── Error classifier ────────────────────────────────────────────────────────
export function classifyError(err) {
  const msg = (err?.message || String(err)).toLowerCase()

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
      title: 'Access Denied',
      body: 'Your token does not have permission to use this model. Make sure it has "Inference" access enabled on huggingface.co.',
    }
  }
  if (msg.includes('503') || msg.includes('loading') || msg.includes('currently loading')) {
    return {
      title: 'Model Loading',
      body: 'The model is cold-starting on HuggingFace servers. Wait 30–60 seconds and try again.',
    }
  }
  if (
    msg.includes('failed to fetch') || msg.includes('networkerror') ||
    msg.includes('cors') || msg.includes('net::') || msg.includes('typeerror: failed')
  ) {
    return {
      title: 'Network / CORS Error',
      body: 'Could not reach the HuggingFace API or download the audio. The recording URL must be publicly accessible and CORS-enabled.',
    }
  }
  if (msg.includes('404') || msg.includes('not found')) {
    return {
      title: 'Audio Not Found',
      body: 'The recording URL returned 404. Make sure the link is correct and the file exists on TelephonyCloud.',
    }
  }
  if (msg.includes('413') || msg.includes('payload too large') || msg.includes('too large')) {
    return {
      title: 'File Too Large',
      body: 'The audio file exceeds the HuggingFace API size limit. Try a shorter recording.',
    }
  }
  if (msg.includes('500') || msg.includes('internal server')) {
    return {
      title: 'HuggingFace Server Error',
      body: 'HuggingFace returned a 500 error. This is on their side — try again in a few minutes.',
    }
  }
  if (msg.includes('no speech') || msg.includes('empty transcript')) {
    return {
      title: 'No Speech Detected',
      body: 'Whisper did not detect any speech in the audio. Check that the recording URL returns real audio content.',
    }
  }
  return {
    title: 'Unexpected Error',
    body: err?.message || String(err),
  }
}

// ─── Step 1: Download audio ──────────────────────────────────────────────────
export async function downloadAudio(url) {
  let response
  try {
    response = await fetch(url)
  } catch (e) {
    throw new Error('Failed to fetch audio: ' + e.message)
  }
  if (!response.ok) {
    if (response.status === 404) throw new Error('404 not found')
    if (response.status === 403) throw new Error('403 forbidden')
    throw new Error(`HTTP ${response.status} downloading audio`)
  }
  return await response.arrayBuffer()
}

// ─── Step 2: Transcribe via Whisper large-v3 ─────────────────────────────────
export async function transcribeAudio(audioBuffer) {
  const blob = new Blob([audioBuffer], { type: 'audio/wav' })

  let res
  try {
    res = await fetch(
      `https://api-inference.huggingface.co/models/${ASR_MODEL}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${HF_TOKEN}`,
          'Content-Type': 'audio/wav',
        },
        body: blob,
      }
    )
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

  const transcript = (data.text || '').trim()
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
    res = await fetch(
      `https://api-inference.huggingface.co/models/${LLM_MODEL}`,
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
  const raw = Array.isArray(data)
    ? data[0]?.generated_text || ''
    : data.generated_text || ''

  if (data.error) {
    if (/quota|credit|limit/i.test(data.error)) throw new Error('429 quota exceeded')
    console.warn('LLM returned error:', data.error)
    return null
  }

  try {
    const start = raw.indexOf('{')
    const end = raw.lastIndexOf('}') + 1
    if (start === -1 || end === 0) throw new Error('no JSON block found')
    return JSON.parse(raw.slice(start, end))
  } catch {
    console.warn('Could not parse LLM JSON:', raw.slice(0, 300))
    return null
  }
}
