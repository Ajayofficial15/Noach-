/**
 * Vercel Serverless Function: Google Places API (New) Autocomplete Proxy
 * Keeps GOOGLE_MAPS_API_KEY strictly on the server (never exposed to browser).
 * Restricts predictions to India (includedRegionCodes: ['in'], regionCode: 'IN')
 * and passes per-field session tokens for Google Maps billing efficiency.
 */

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'GOOGLE_MAPS_API_KEY_NOT_CONFIGURED',
      message: 'Google Maps Places API key is not configured on the server.'
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const input = typeof body.input === 'string' ? body.input.trim() : '';
    const sessionToken = typeof body.sessionToken === 'string' ? body.sessionToken.trim() : '';

    if (input.length < 2 || input.length > 200) {
      return res.status(400).json({
        error: 'INVALID_INPUT',
        message: 'Search input must be between 2 and 200 characters.'
      });
    }

    const requestPayload = {
      input,
      includedRegionCodes: ['in'],
      regionCode: 'IN',
      languageCode: 'en'
    };

    if (sessionToken) {
      requestPayload.sessionToken = sessionToken;
    }

    const googleRes = await fetch('https://places.googleapis.com/v1/places:autocomplete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey
      },
      body: JSON.stringify(requestPayload)
    });

    const data = await googleRes.json().catch(() => ({}));

    if (!googleRes.ok) {
      return res.status(googleRes.status).json({
        error: 'PLACES_API_ERROR',
        message: (data && data.error && data.error.message) || 'Failed to fetch location suggestions.'
      });
    }

    const suggestions = Array.isArray(data.suggestions)
      ? data.suggestions
          .filter(item => item && item.placePrediction && item.placePrediction.placeId)
          .map(item => {
            const pred = item.placePrediction;
            const mainText = (pred.structuredFormat && pred.structuredFormat.mainText && pred.structuredFormat.mainText.text) || '';
            const secondaryText = (pred.structuredFormat && pred.structuredFormat.secondaryText && pred.structuredFormat.secondaryText.text) || '';
            const description = (pred.text && pred.text.text) || [mainText, secondaryText].filter(Boolean).join(', ');
            return {
              placeId: pred.placeId,
              mainText: mainText || description,
              secondaryText,
              description
            };
          })
      : [];

    return res.status(200).json({ suggestions });
  } catch (err) {
    console.error('places-autocomplete error:', err);
    return res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Unable to fetch location suggestions.'
    });
  }
};
