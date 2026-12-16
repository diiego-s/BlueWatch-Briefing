// Formatting of the briefing: takes the JSON from the Mission Briefing and returns the text to print.
// No business logic here: verdict, statuses and thresholds all come from the services.

// Colors (ANSI codes). Switched off when the output is not a terminal or NO_COLOR is set.
const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code, text) => (useColor ? `\x1b[${code}m${text}\x1b[0m` : text);

export const bold = (text) => paint('1', text);
const red = (text) => paint('31', text);
const green = (text) => paint('32', text);
const yellow = (text) => paint('33', text);
// Used by the menu for the mission under the cursor: bold and cyan
export const highlight = (text) => paint('1;36', text);

// Clears the screen and the scrollback, so there is nothing to scroll up to
export const clearScreen = () => process.stdout.write('\x1b[2J\x1b[3J\x1b[H');

const round = (n) => Number(n.toFixed(2));

// Value with its unit; the unit "reports" is left out ("Hazard reports: 2")
const withUnit = (value, unit) => (unit === 'reports' ? `${value}` : `${value} ${unit}`);

// One line for each check: symbol and color depend on its status
const formatCheck = (c) => {
    if (c.status === 'missing')
        return red(`  ✖ ${c.label}: data not available`);

    const threshold = withUnit(c.threshold, c.unit);
    const value = withUnit(c.value, c.unit);
    switch (c.status) {
        case 'tolerated':
            return yellow(`  ⚠ ${c.label}: ${value} (threshold ${threshold}, tolerated up to ${withUnit(round(c.threshold + c.tolerance), c.unit)})`);
        case 'exceeded':
            return red(`  ✖ ${c.label}: ${value} (threshold ${threshold}) EXCEEDED`);
        default:
            return `  ${green('✔')} ${c.label}: ${value} (threshold ${threshold})`;
    }
};

export const formatBriefing = (briefing) => {
    const { mission, assessment } = briefing;
    const verdict = assessment.verdict === 'GO' ? green(bold('GO')) : red(bold('NO-GO'));
    return [
        bold(`Mission ${mission.id}: ${mission.title}`),
        `Verdict: ${verdict}`,
        '',
        ...assessment.checks.map(formatCheck),
        '',
        `Suggestion: ${assessment.suggestion}`
    ].join('\n');
};