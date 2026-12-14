const express = require('express');

const app = express();
const port = process.env.PORT || 3001;

const MARINE_URL = 'https://marine-api.open-meteo.com/v1/marine';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

// Highest value of a list, ignoring nulls; null if there are no values
const max = (values) => {
    const numbers = (values || []).filter((v) => typeof v === 'number');
    return numbers.length > 0 ? Math.max(...numbers) : null;
};

// Call one Open-Meteo API. Any problem (network, HTTP error, {"error": true, "reason": ...})
// is turned into a plain Error, so the route handles only one kind of failure.
const callOpenMeteo = async (baseUrl, params) => {
    const url = `${baseUrl}?${new URLSearchParams(params)}`;

    let response;
    try {
        response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    } catch (err) {
        throw new Error('Open-Meteo is not reachable');
    }

    let body = null;
    try {
        body = await response.json();
    } catch (err) {
        // body is not JSON: handled below
    }

    if (!response.ok || (body && body.error)) {
        throw new Error(body && body.reason ? body.reason : `Open-Meteo error (HTTP ${response.status})`);
    }
    return body;
};

// GET /weather?latitude=39.14&longitude=9.52&date=2026-12-16
app.get('/weather', async (req, res) => {
    const { latitude, longitude, date } = req.query;
    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);

    // Input validation -> 400 Bad Request
    if (Number.isNaN(lat) || lat < -90 || lat > 90)
        return res.status(400).json({ error: "latitude is required and must be between -90 and 90" });
    if (Number.isNaN(lon) || lon < -180 || lon > 180)
        return res.status(400).json({ error: "longitude is required and must be between -180 and 180" });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || ''))
        return res.status(400).json({ error: "date is required, format YYYY-MM-DD" });

    const common = { latitude: lat, longitude: lon, start_date: date, end_date: date, timezone: 'auto' };

    try {
        // The two Open-Meteo calls are independent: run them in parallel
        const [marine, forecast] = await Promise.all([
            callOpenMeteo(MARINE_URL, { ...common, hourly: 'wave_height,wave_period,sea_surface_temperature' }),
            callOpenMeteo(FORECAST_URL, { ...common, hourly: 'wind_speed_10m' })
        ]);

        // Our own stable JSON: Open-Meteo field names never leave this service
        res.status(200).json({
            latitude: lat,
            longitude: lon,
            date,
            waveHeightM: max(marine.hourly.wave_height),
            wavePeriodS: max(marine.hourly.wave_period),
            seaTempC: max(marine.hourly.sea_surface_temperature),
            windSpeedKmh: max(forecast.hourly.wind_speed_10m),
            source: 'Open-Meteo'
        });
    } catch (err) {
        // External API problem -> 502 Bad Gateway
        res.status(502).json({ error: "Weather provider error", detail: err.message });
    }
});

app.listen(port, () => console.log(`weather-adapter listening on port ${port}!`));