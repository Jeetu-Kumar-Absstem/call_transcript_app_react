export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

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
}
