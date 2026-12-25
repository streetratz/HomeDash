export interface ChangelogRelease {
  version: string;
  date: string | null;
  body: string;
}

const RELEASE_HEADING = /^## \[([^\]]+)\](?:\s*-\s*(\S+))?\s*$/;

/**
 * Splits a Keep a Changelog document into its released versions, newest first,
 * skipping `[Unreleased]` and versions with no notes.
 */
export function latestReleases(markdown: string, limit: number): ChangelogRelease[] {
  const releases: ChangelogRelease[] = [];
  let current: { version: string; date: string | null; lines: string[] } | null = null;

  const flush = () => {
    if (!current || current.version.toLowerCase() === 'unreleased') return;
    const body = current.lines.join('\n').trim();
    if (body) releases.push({ version: current.version, date: current.date, body });
  };

  for (const line of markdown.split(/\r?\n/)) {
    const match = RELEASE_HEADING.exec(line);
    if (match) {
      flush();
      if (releases.length >= limit) return releases;
      current = { version: match[1]!, date: match[2] ?? null, lines: [] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  flush();
  return releases.slice(0, limit);
}
