// Settings read from environment variables (defaults are for running outside Docker)
const config = {
    port: process.env.PORT || 3003,
    dataServiceUrl: process.env.DATA_SERVICE_URL || 'http://localhost:3000',
    weatherAdapterUrl: process.env.WEATHER_ADAPTER_URL || 'http://localhost:3001',
    missionSafetyUrl: process.env.MISSION_SAFETY_URL || 'http://localhost:3002',
    basicUser: process.env.BASIC_USER,
    basicPassword: process.env.BASIC_PASSWORD
};

// Without credentials the service would be unusable: refuse to start
if (!config.basicUser || !config.basicPassword) {
    console.error('BASIC_USER and BASIC_PASSWORD must be set');
    process.exit(1);
}

module.exports = config;