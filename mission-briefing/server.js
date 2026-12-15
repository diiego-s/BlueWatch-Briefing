const express = require('express');
const config = require('./config');
const routes = require('./routes');
const { ServiceError } = require('./services');

const app = express();

app.use(routes);

// Error handler: a failing downstream service -> 502 Bad Gateway
app.use((err, req, res, next) => {
    if (err instanceof ServiceError)
        return res.status(502).json({ error: "Downstream service error", service: err.service, detail: err.message });
    console.error(err);
    res.status(500).json({ error: "Internal error" });
});

app.listen(config.port, () => console.log(`mission-briefing listening on port ${config.port}!`));