/**
 * Vercel Serverless Function: POST /api/summarize
 * Accepts an active board JSON snapshot and calls the Groq API
 * (OpenAI-compatible Chat Completions) to generate a structured
 * engineering standup digest.
 *
 * When GROQ_API_KEY is missing, rate-limited, or offline, returns
 * `{ fallback: true }` so the client seamlessly renders the deterministic
 * local analyzer without surfacing errors.
 */

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions'
const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-20b'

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

  const apiKey = process.env.GROQ_API_KEY?.trim()
  if (!apiKey) {
    return res.status(200).json({
      fallback: true,
      reason: 'GROQ_API_KEY is not configured',
    })
  }

  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL
  const prompt = [
    'You are an engineering lead summarizing a sprint board for a concise technical standup.',
    'Analyze the JSON board snapshot below and return a JSON object with exactly three string arrays:',
    '- "executivePulse": 2-3 concise bullets covering completion rate and active workload across columns.',
    '- "bottlenecksAndRisks": 2-3 concise bullets identifying overloaded columns, Critical/High items stuck, and overdue tasks.',
    '- "recommendedNextActions": 2-3 concrete, prioritized next engineering actions.',
    'Every array element must be a plain string (not an object). Keep each bullet crisp (max 28 words) and grounded strictly in the provided snapshot.',
    '',
    'Board Snapshot JSON:',
    JSON.stringify(snapshot),
  ].join('\n')

  try {
    const groqResponse = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.25,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: 'Always respond with valid JSON matching the requested schema.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
      }),
    })

    if (!groqResponse.ok) {
      return res.status(200).json({
        fallback: true,
        reason: `Groq API returned status ${groqResponse.status}`,
      })
    }

    const payload = await groqResponse.json()
    const rawText = payload?.choices?.[0]?.message?.content
    if (!rawText) {
      return res.status(200).json({
        fallback: true,
        reason: 'Empty response from Groq API',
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
        reason: 'Unexpected Groq JSON structure',
      })
    }

    return res.status(200).json({
      source: 'groq',
      model,
      executivePulse: parsed.executivePulse,
      bottlenecksAndRisks: parsed.bottlenecksAndRisks,
      recommendedNextActions: parsed.recommendedNextActions,
    })
  } catch {
    return res.status(200).json({
      fallback: true,
      reason: 'Groq request failed',
    })
  }
}
