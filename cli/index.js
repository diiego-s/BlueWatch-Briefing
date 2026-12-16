import { input, password, select, confirm, Separator } from '@inquirer/prompts';
import { setCredentials, getMissions, getBriefing, ApiError } from './api.js';
import { formatBriefing, bold, highlight, clearScreen } from './display.js';

const MAX_LOGIN_ATTEMPTS = 3;

// Values of the two special entries of the menu (the missions use their numeric id)
const LOGOUT = 'logout';
const EXIT = 'exit';

// Every screen starts from here: clear the terminal (scrollback included) and print the title,
// so nothing else is on screen
const showHeader = () => {
    clearScreen();
    console.log(bold('🌊 BlueWatch Mission Briefing 🌊') + '\n');
};

// Ask for the credentials until the service accepts them (the check is a call to GET /missions).
// Returns the list of missions, or null after too many wrong attempts.
const login = async () => {
    for (let attempt = 1; attempt <= MAX_LOGIN_ATTEMPTS; attempt++) {
        const username = await input({ message: 'Username:' });
        const secret = await password({ message: 'Password:', mask: '*' });
        setCredentials(username, secret);

        try {
            return await getMissions();
        } catch (err) {
            // 401 = wrong credentials: ask again. Any other error (service down...) goes to the main handler
            if (err instanceof ApiError && err.status === 401) {
                console.log(`Wrong username or password (attempt ${attempt} of ${MAX_LOGIN_ATTEMPTS})\n`);
                continue;
            }
            throw err;
        }
    }
    return null;
};

// Menu entries: "101 - Coastal Clean (Miami, 2026-12-14)", then Log out and Exit
const buildChoices = (missions) => [
    ...missions.map((m) => {
        const details = [m.location, m.date].filter(Boolean).join(', ');
        return {
            name: `${m.idmission} - ${m.title}` + (details ? ` (${details})` : ''),
            value: m.idmission
        };
    }),
    new Separator(),
    { name: 'Log out', value: LOGOUT },
    { name: 'Exit', value: EXIT }
];

// Menu and briefings. Returns LOGOUT or EXIT, depending on how the user leaves.
const menu = async (missions) => {
    const choices = buildChoices(missions);

    while (true) {
        showHeader();
        const choice = await select({
            message: 'Choose a mission:',
            choices,
            loop: false,                          // the list does not wrap around at the ends
            theme: { style: { highlight } }       // the entry under the cursor: bold and cyan
        });

        if (choice === LOGOUT || choice === EXIT) return choice;

        showHeader();
        try {
            console.log(formatBriefing(await getBriefing(choice)) + '\n');
        } catch (err) {
            // Errors of the services (404, 422, 502...) are shown, then the user can choose again
            if (!(err instanceof ApiError)) throw err;
            console.log(`Error: ${err.message}\n`);
        }

        if (!(await confirm({ message: 'Check another mission?', default: true }))) return EXIT;
    }
};

const main = async () => {
    showHeader();

    while (true) {
        const missions = await login();
        if (missions === null) {
            console.log('Too many failed attempts.');
            process.exitCode = 1;
            return;
        }
        if (missions.length === 0) {
            console.log('There are no missions.');
            return;
        }

        if ((await menu(missions)) === EXIT) {
            console.log('Bye');
            return;
        }

        // Logout: back to the login screen
        showHeader();
        console.log('You have been logged out.\n');
    }
};

main().catch((err) => {
    // Ctrl+C during a prompt: leave quietly
    if (err.name === 'ExitPromptError') {
        console.log('\nBye');
        return;
    }
    console.error(err instanceof ApiError ? `Error: ${err.message}` : err);
    process.exitCode = 1;
});