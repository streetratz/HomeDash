import { describe, expect, it } from 'vitest';
import { latestReleases } from '../changelogReleases.js';

const DOC = [
  '# Changelog',
  '',
  'Intro text.',
  '',
  '## [Unreleased]',
  '',
  '### Added',
  '- Pending thing',
  '',
  '## [3.4.5] - 2026-12-21',
  '',
  '### Fixed',
  '- Newest fix',
  '',
  '## [3.4.4] - 2026-12-20',
  '',
  '## [3.4.0] - 2026-12-01',
  '- Older change',
  '',
  '## [3.3.0] - 2026-11-01',
  '- Oldest change',
].join('\n');

describe('latestReleases', () => {
  it('returns released versions newest first, skipping Unreleased and empty ones', () => {
    const releases = latestReleases(DOC, 2);
    expect(releases.map((r) => [r.version, r.date])).toEqual([
      ['3.4.5', '2026-12-21'],
      ['3.4.0', '2026-12-01'],
    ]);
    expect(releases[0]!.body).toBe('### Fixed\n- Newest fix');
  });

  it('returns what exists when there are fewer releases than the limit', () => {
    expect(latestReleases(DOC, 10).map((r) => r.version)).toEqual(['3.4.5', '3.4.0', '3.3.0']);
    expect(latestReleases('# Changelog\n\n## [Unreleased]\n- x', 3)).toEqual([]);
  });
});
