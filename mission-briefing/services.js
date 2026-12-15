// An error caused by one of the other services (keeps the service name and its HTTP status)
class ServiceError extends Error {
    constructor(service, message, status = null) {
        super(message);
        this.service = service;
        this.status = status;
    }
}

// Call another service and return its JSON answer.
// Any failure (service down, timeout, HTTP error) becomes a ServiceError.
const callService = async (service, url, options = {}) => {
    let response;
    try {
        response = await fetch(url, { ...options, signal: AbortSignal.timeout(15000) });
    } catch (err) {
        throw new ServiceError(service, `${service} is not reachable`);
    }

    // The answer should be JSON; if it is not, body stays null
    const body = await response.json().catch(() => null);

    if (!response.ok) {
        const detail = body && (body.detail || body.error || body.message);
        throw new ServiceError(service, detail || `${service} answered with HTTP ${response.status}`, response.status);
    }
    return body;
};

module.exports = { callService, ServiceError };