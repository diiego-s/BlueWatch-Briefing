const { Router } = require('express');
const config = require('./config');
const requireAuth = require('./auth');
const { callService } = require('./services');

const router = Router();

// Every route of this service requires authentication
router.use(requireAuth);

// GET /missions -> forwarded to the Data Service, fills the menu of the CLI
router.get('/missions', async (req, res) => {
    const missions = await callService('data-service', `${config.dataServiceUrl}/missions/list`);
    res.status(200).json(missions);
});

// GET /briefing/missions/:id -> integrated briefing
router.get('/briefing/missions/:id', async (req, res) => {
    // The id must be made only of digits -> otherwise 400 Bad Request
    if (!/^\d+$/.test(req.params.id))
        return res.status(400).json({ error: "Invalid mission id" });
    const id = req.params.id;

    // STEP 1 (in sequence): the mission, because the next steps need its coordinates and date
    let mission;
    try {
        mission = await callService('data-service', `${config.dataServiceUrl}/missions/${id}`);
    } catch (err) {
        if (err.service === 'data-service' && err.status === 404)
            return res.status(404).json({ message: "Mission not found" });
        throw err;
    }

    // A mission without coordinates or date cannot have a forecast -> 422 Unprocessable Content
    if (mission.latitude == null || mission.longitude == null || !mission.date)
        return res.status(422).json({ error: "The mission has no coordinates or date, so no forecast is possible" });

    // STEP 2 (in parallel): reports of the mission and weather forecast do not depend on each other
    const weatherQuery = new URLSearchParams({
        latitude: mission.latitude,
        longitude: mission.longitude,
        date: mission.date
    });
    const [reports, weather] = await Promise.all([
        callService('data-service', `${config.dataServiceUrl}/missions/${id}/reports`),
        callService('weather-adapter', `${config.weatherAdapterUrl}/weather?${weatherQuery}`)
    ]);

    // STEP 3: the verdict is computed by Mission Safety
    const assessment = await callService('mission-safety', `${config.missionSafetyUrl}/assess`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weather, reports })
    });

    // STEP 4: this service does not calculate anything, it only assembles the answers
    const hazardCheck = assessment.checks.find((c) => c.name === 'hazardReports');
    res.status(200).json({
        mission: {
            id: mission.idmission,
            title: mission.title,
            location: mission.location,
            status: mission.status,
            date: mission.date
        },
        weather,
        hazardReports: hazardCheck ? hazardCheck.value : 0,
        assessment
    });
});

module.exports = router;