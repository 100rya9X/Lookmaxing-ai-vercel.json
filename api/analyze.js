export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { image } = req.body;
    if (!image) return res.status(400).json({ error: 'No image provided' });

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) return res.status(500).json({ error: 'Server not configured.' });

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-opus-4-5',
        max_tokens: 1600,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } },
            { type: 'text', text: `You are LookMaxAI. Carefully study this SPECIFIC face. Return ONLY raw JSON: {"overallScore":<1-10 decimal>,"scoreLabel":"<tier>","scoreDesc":"<one sentence>","subScores":{"Symmetry":<1-100>,"Jawline":<1-100>,"Skin":<1-100>,"Eyes":<1-100>,"Structure":<1-100>},"faceShape":"<face shape>","faceAnalysis":"<3 sentences>","hairstyleSuggestions":["<h1>","<h2>","<h3>"],"skincareRoutine":{"morning":["<s1>","<s2>","<s3>"],"evening":["<s1>","<s2>","<s3>"]},"jawlineTips":["<t1>","<t2>","<t3>"],"styleTips":["<t1>","<t2>","<t3>"],"topTip":"<one tip>","beforeAfterTips":{"hair":"<now | potential>","skin":"<now | potential>","jaw":"<now | potential>","style":"<now | potential>"}} Be positive, Gen-Z language, specific to this face.` }
          ]
        }]
      })
    });

    if (!response.ok) {
      const e = await response.json().catch(() => ({}));
      return res.status(response.status).json({ error: e.error?.message || 'AI error' });
    }

    const data = await response.json();
    const raw = data.content.map(b => b.text || '').join('').trim();
    let parsed;
    try { parsed = JSON.parse(raw); }
    catch { const m = raw.match(/\{[\s\S]*\}/); if (m) parsed = JSON.parse(m[0]); else throw new Error('Invalid response'); }

    return res.status(200).json({ result: parsed });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Something went wrong' });
  }
}
