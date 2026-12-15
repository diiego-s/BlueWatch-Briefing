const express = require('express');

const app = express();
const port = process.env.PORT || 3002;

app.use(express.json());

// Thresholds and tolerances, configurable through environment variables
const config = {
    maxWaveM: Number(process.env.MAX_WAVE_M ?? 2.0),
    waveToleranceM: Number(process.env.WAVE_TOLERANCE_M ?? 0.3),
    maxWindKmh: Number(process.env.MAX_WIND_KMH ?? 25),
    windToleranceKmh: Number(process.env.WIND_TOLERANCE_KMH ?? 3),
    maxHazardReports: Number(process.env.MAX_HAZARD_REPORTS ?? 1),
    hazardType: (process.env.HAZARD_TYPE || 'hazard').toLowerCase()
};

// Evaluate one value against its threshold:
// ok (within threshold), tolerated (above threshold but within tolerance),
// exceeded (beyond tolerance), missing (no data)
const evaluate = (name, label, value, threshold, tolerance, unit) => {
    let status;
    if (typeof value !== 'number' || Number.isNaN(value)) status = 'missing';
    else if (value <= threshold) status = 'ok';
    else if (value <= threshold + tolerance) status = 'tolerated';
    else status = 'exceeded';
    return { name, label, value: status === 'missing' ? null : value, threshold, tolerance, unit, status };
};

// Alert text for a check that is not ok
const alertFor = (c) => {
    if (c.status === 'missing')
        return `${c.label}: data not available`;
    if (c.status === 'tolerated')
        return `${c.label}: ${c.value} ${c.unit} above the threshold of ${c.threshold} ${c.unit} (tolerated up to ${c.threshold + c.tolerance} ${c.unit})`;
    return `${c.label}: ${c.value} ${c.unit} beyond the threshold of ${c.threshold} ${c.unit}`;
};

// POST /assess
// Body: { "weather": { "waveHeightM": 2.4, "windSpeedKmh": 28 }, "reports": [ { "type": "hazard" } ] }
app.post('/assess', (req, res) => {
    const { weather, reports } = req.body || {};

    // Input validation -> 400 Bad Request
    if (!weather || typeof weather !== 'object' || Array.isArray(weather))
        return res.status(400).json({ error: "weather is required and must be an object" });
    if (!Array.isArray(reports))
        return res.status(400).json({ error: "reports is required and must be an array" });

    const hazardCount = reports.filter(
        (r) => r && typeof r.type === 'string' && r.type.toLowerCase() === config.hazardType
    ).length;

    const checks = [
        evaluate('waveHeight', 'Wave height', weather.waveHeightM, config.maxWaveM, config.waveToleranceM, 'm'),
        evaluate('windSpeed', 'Wind speed', weather.windSpeedKmh, config.maxWindKmh, config.windToleranceKmh, 'km/h'),
        evaluate('hazardReports', 'Hazard reports', hazardCount, config.maxHazardReports, 0, 'reports')
    ];

    // Verdict rules:
    // - any missing data            -> NO-GO
    // - 2 or more checks not ok     -> NO-GO
    // - exactly 1 check not ok      -> GO if tolerated, NO-GO if exceeded
    // - no check outside threshold  -> GO
    const notOk = checks.filter((c) => c.status !== 'ok');
    let verdict = 'GO';
    if (checks.some((c) => c.status === 'missing')) verdict = 'NO-GO';
    else if (notOk.length >= 2) verdict = 'NO-GO';
    else if (notOk.length === 1 && notOk[0].status === 'exceeded') verdict = 'NO-GO';

    const alerts = notOk.map(alertFor);

    let suggestion;
    if (verdict === 'NO-GO') suggestion = 'Postpone the mission and check the conditions again';
    else if (alerts.length > 0) suggestion = 'The mission can go ahead, paying attention to the flagged parameter';
    else suggestion = 'Conditions within limits: the mission can go ahead';

    res.status(200).json({ verdict, checks, alerts, suggestion });
});

// Malformed JSON body -> 400 with a JSON error instead of the default HTML page
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed')
        return res.status(400).json({ error: "Invalid JSON body" });
    res.status(500).json({ error: "Internal error" });
});

app.listen(port, () => console.log(`mission-safety listening on port ${port}!`));