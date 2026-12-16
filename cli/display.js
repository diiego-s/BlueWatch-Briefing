// Formatting of the briefing: takes the JSON from the Mission Briefing and returns the text to print.
// No business logic here: verdict, statuses and thresholds all come from the services.

const round = (n) => Number(n.toFixed(2));

// Value with its unit; the unit "reports" is left out ("Hazard reports: 2")
const withUnit = (value, unit) => (unit === 'reports' ? `${value}` : `${value} ${unit}`);

// One line for each check, depending on its status
const formatCheck = (c) => {
    if (c.status === 'missing')
        return `- ${c.label}: data not available`;

    const threshold = withUnit(c.threshold, c.unit);
    switch (c.status) {
        case 'tolerated':
            return `- ${c.label}: ${withUnit(c.value, c.unit)} (threshold ${threshold}, tolerated up to ${withUnit(round(c.threshold + c.tolerance), c.unit)})`;
        case 'exceeded':
            return `- ${c.label}: ${withUnit(c.value, c.unit)} (threshold ${threshold}) EXCEEDED`;
        default:
            return `- ${c.label}: ${withUnit(c.value, c.unit)} (threshold ${threshold})`;
    }
};

export const formatBriefing = (briefing) => {
    const { mission, assessment } = briefing;
    return [
        `Mission ${mission.id}: ${mission.title}`,
        `Verdict: ${assessment.verdict}`,
        ...assessment.checks.map(formatCheck),
        `Suggestion: ${assessment.suggestion}`
    ].join('\n');
};