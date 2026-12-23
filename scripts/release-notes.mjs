// Prints a version's section of CHANGELOG.md, for the release notes. Fails if there's none, or if
// there are changes under "Unreleased": the release would include them without saying so.
//
// Usage: node scripts/release-notes.mjs <version>

import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

function section(changelog, title) {
    const lines = changelog.split(/\r?\n/);
    const start = lines.findIndex(x => x === `## ${title}` || x.startsWith(`## ${title} `));
    if (start === -1) {
        return '';
    }
    const length = lines.slice(start + 1).findIndex(x => x.startsWith('## '));
    return lines.slice(start + 1, length === -1 ? undefined : start + 1 + length).join('\n').trim();
}

export function releaseNotes(changelog, version) {
    if (/^- /m.test(section(changelog, 'Unreleased'))) {
        throw new Error(`CHANGELOG.md has unreleased changes, which a ${version} release would include. ` +
            `Move them to the version being released, or release ${version} from a branch without them.`);
    }
    const notes = section(changelog, version);
    if (!notes) {
        throw new Error(`No CHANGELOG.md section for ${version}`);
    }
    return notes;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    try {
        console.log(releaseNotes(fs.readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8'), process.argv[2]));
    } catch(e) {
        console.error(e.message);
        process.exit(1);
    }
}
