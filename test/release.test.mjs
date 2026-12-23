import test from 'node:test';
import assert from 'node:assert/strict';
import {releaseNotes} from '../scripts/release-notes.mjs';

const released = '## 0.6.1 (2026-12-20)\n\n### Fixed\n- A fix\n\n## 0.6.0 (2026-12-16)\n- Older\n';

test('release notes are the version\'s own section', () => {
    assert.equal(releaseNotes(`# Changelog\n\n${released}`, '0.6.1'), '### Fixed\n- A fix');
    assert.equal(releaseNotes(`# Changelog\n\n${released}`.replaceAll('\n', '\r\n'), '0.6.0'), '- Older');
    assert.throws(() => releaseNotes(released, '0.6'), /No CHANGELOG.md section/);
    assert.throws(() => releaseNotes(released, '0.7.0'), /No CHANGELOG.md section/);
});

test('a version is not released while there are unreleased changes', () => {
    assert.throws(() => releaseNotes(`# Changelog\n\n## Unreleased\n\n### New\n- Something\n\n${released}`, '0.6.1'),
                  /unreleased changes/);
    assert.equal(releaseNotes(`# Changelog\n\n## Unreleased\n\n${released}`, '0.6.1'), '### Fixed\n- A fix');
});
