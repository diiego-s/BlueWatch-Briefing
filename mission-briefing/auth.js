const config = require('./config');

// HTTP Basic: the client sends "Authorization: Basic <base64 of user:password>".
// We build the expected header once, from the credentials in the environment variables.
const expectedHeader = 'Basic ' + Buffer.from(`${config.basicUser}:${config.basicPassword}`).toString('base64');

const requireAuth = (req, res, next) => {
    // Right credentials -> go on with the request
    if (req.headers.authorization === expectedHeader)
        return next();

    // Missing or wrong credentials -> 401 Unauthorized
    res.set('WWW-Authenticate', 'Basic realm="BlueWatch Mission Briefing"');
    res.status(401).json({ error: "Authentication required" });
};

module.exports = requireAuth;