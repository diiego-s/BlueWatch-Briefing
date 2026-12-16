// The only service the CLI talks to is the Mission Briefing
const BASE_URL = process.env.BRIEFING_URL || 'http://localhost:3003';

let authHeader = null;

// Keeps the credentials in memory for the next requests (HTTP Basic)
export const setCredentials = (username, password) => {
    authHeader = 'Basic ' + Buffer.from(`${username}:${password}`).toString('base64');
};

// An error with a message ready to be shown to the user (status is the HTTP status, if any)
export class ApiError extends Error {
    constructor(message, status = null) {
        super(message);
        this.status = status;
    }
}

const get = async (path) => {
    let response;
    try {
        response = await fetch(BASE_URL + path, {
            headers: { Authorization: authHeader },
            signal: AbortSignal.timeout(30000)
        });
    } catch (err) {
        throw new ApiError(`Cannot reach the Mission Briefing service at ${BASE_URL}`);
    }

    const body = await response.json().catch(() => null);

    if (!response.ok) {
        // Error bodies look like {"error": ...}, {"message": ...} or, for a failing service, {"error", "service", "detail"}
        const parts = body ? [body.error || body.message, body.service && `(${body.service})`, body.detail] : [];
        const message = parts.filter(Boolean).join(' ') || `Request failed with HTTP ${response.status}`;
        throw new ApiError(message, response.status);
    }
    return body;
};

// GET /missions -> list of missions (also used to check the credentials)
export const getMissions = () => get('/missions');

// GET /briefing/missions/:id -> integrated briefing
export const getBriefing = (id) => get(`/briefing/missions/${id}`);