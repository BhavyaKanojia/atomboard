/**
 * Vercel Serverless Function: POST /api/summarize
 * Accepts an active board JSON snapshot and calls the Google Gemini API
 * to generate a structured engineering standup digest.
 *
 * When GEMINI_API_KEY is missing, rate-limited, or offline, returns
 * `{ fallback: true }` so the client seamlessly renders the deterministic
 * local analyzer without surfacing errors.
 */

const GEMINI_MODEL = 'gemini-2.5-flash'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  let body = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request body' })
    }
  }

  const snapshot = body?.snapshot
  if (!snapshot || !Array.isArray(snapshot.columns)) {
    return res.status(400).json({ error: 'Missing board snapshot payload' })
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) {
    return res.status(200).json({
      fallback: true,
      reason: 'GEMINI_API_KEY is not configured',
    })
  }

  const prompt = [
    'You are an engineering lead summarizing a sprint board for a concise technical standup.',
    'Analyze the JSON board snapshot below and return a JSON object with exactly three string arrays:',
    '- "executivePulse": 2-3 concise bullets covering completion rate and active workload across columns.',
    '- "bottlenecksAndRisks": 2-3 concise bullets identifying overloaded columns, Critical/High items stuck, and overdue tasks.',
    '- "recommendedNextActions": 2-3 concrete, prioritized next engineering actions.',
    'Keep each bullet crisp (max 28 words), factual, and grounded strictly in the provided snapshot.',
    '',
    'Board Snapshot JSON:',
    JSON.stringify(snapshot),
  ].join('\n')

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`
    const geminiResponse = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.25,
          responseMimeType: 'application/json',
        },
      }),
    })

    if (!geminiResponse.ok) {
      return res.status(200).json({
        fallback: true,
        reason: `Gemini API returned status ${geminiResponse.status}`,
      })
    }

    const payload = await geminiResponse.json()
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) {
      return res.status(200).json({
        fallback: true,
        reason: 'Empty response from Gemini API',
      })
    }

    const parsed = JSON.parse(rawText)
    const isValidArray = (arr) =>
      Array.isArray(arr) && arr.length > 0 && arr.every((item) => typeof item === 'string')

    if (
      !isValidArray(parsed.executivePulse) ||
      !isValidArray(parsed.bottlenecksAndRisks) ||
      !isValidArray(parsed.recommendedNextActions)
    ) {
      return res.status(200).json({
        fallback: true,
        reason: 'Unexpected Gemini JSON structure',
      })
    }

    return res.status(200).json({
      source: 'gemini',
      model: GEMINI_MODEL,
      executivePulse: parsed.executivePulse,
      bottlenecksAndRisks: parsed.bottlenecksAndRisks,
      recommendedNextActions: parsed.recommendedNextActions,
    })
  } catch {
    return res.status(200).json({
      fallback: true,
      reason: 'Gemini request failed',
    })
  }
}
