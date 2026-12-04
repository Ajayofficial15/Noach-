/**
 * Vercel Serverless Function: Google Places API (New) Place Details Proxy
 * Retrieves confirmed formattedAddress, latitude, longitude, and placeId
 * using the matching field sessionToken to conclude the autocomplete session.
 */

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Use GET.' });
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'GOOGLE_MAPS_API_KEY_NOT_CONFIGURED',
      message: 'Google Maps Places API key is not configured on the server.'
    });
  }

  try {
    const placeId = typeof req.query.placeId === 'string' ? req.query.placeId.trim() : '';
    const sessionToken = typeof req.query.sessionToken === 'string' ? req.query.sessionToken.trim() : '';

    if (!placeId || !/^[A-Za-z0-9_-]{8,256}$/.test(placeId)) {
      return res.status(400).json({
        error: 'INVALID_PLACE_ID',
        message: 'A valid Google Place ID is required.'
      });
    }

    const params = new URLSearchParams({ languageCode: 'en' });
    if (sessionToken) {
      params.set('sessionToken', sessionToken);
    }

    const googleUrl = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?${params.toString()}`;
    const googleRes = await fetch(googleUrl, {
      method: 'GET',
      headers: {
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'id,formattedAddress,location,displayName'
      }
    });

    const data = await googleRes.json().catch(() => ({}));

    if (!googleRes.ok) {
      return res.status(googleRes.status).json({
        error: 'PLACE_DETAILS_ERROR',
        message: (data && data.error && data.error.message) || 'Failed to retrieve place details.'
      });
    }

    const lat = data.location && typeof data.location.latitude === 'number' ? data.location.latitude : null;
    const lng = data.location && typeof data.location.longitude === 'number' ? data.location.longitude : null;
    const formattedAddress = data.formattedAddress || (data.displayName && data.displayName.text) || '';

    if (!data.id || !formattedAddress || lat === null || lng === null) {
      return res.status(502).json({
        error: 'INCOMPLETE_PLACE_DETAILS',
        message: 'Place details response missing required address or coordinates.'
      });
    }

    return res.status(200).json({
      placeId: data.id,
      formattedAddress,
      latitude: lat,
      longitude: lng
    });
  } catch (err) {
    console.error('place-details error:', err);
    return res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Unable to retrieve selected place details.'
    });
  }
};
