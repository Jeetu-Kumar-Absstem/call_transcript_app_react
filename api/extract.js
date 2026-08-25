const HF_TOKEN = process.env.HF_TOKEN || process.env.VITE_HF_TOKEN
const LLM_MODEL = 'mistralai/Mistral-7B-Instruct-v0.3'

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

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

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
}
