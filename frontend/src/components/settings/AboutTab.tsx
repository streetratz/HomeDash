/**
 * About tab — build info, server info, and changelog.
 * Visible to all authenticated users (read-only).
 */

import { useQuery } from '@tanstack/react-query';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { demotedHeadings } from '../../lib/markdownHeadings.js';
import { latestReleases } from '../../lib/changelogReleases.js';
import {
  GitCommitHorizontal,
  Calendar,
  Server,
  Clock,
  Tag,
  FileText,
  ChevronRight,
} from 'lucide-react';
import { apiClient } from '../../lib/apiClient.js';
import {
  APP_VERSION,
  BUILD_DATE,
  GIT_COMMIT,
  COMMIT_URL,
  RELEASES_URL,
} from '../../lib/buildInfo.js';
import { SettingsLoadingState } from './SettingsDataState.js';
import { ExternalLink } from '../ui/external-link.js';

// Each release is an h4 under the h3 "Changelog"; its `### Added` etc. become h5.
const RELEASE_HEADINGS = demotedHeadings(2);
const RELEASE_LIMIT = 3;

/** Runtime fields are returned to admins only. */
interface SystemInfo {
  version: string;
  nodeVersion?: string;
  environment?: string;
  uptime?: number;
  uptimeHuman?: string;
}

function useSystemInfo() {
  return useQuery<SystemInfo>({
    queryKey: ['system-info'],
    queryFn: () => apiClient.get<SystemInfo>('/api/system/info'),
    staleTime: 60_000,
    refetchInterval: 60_000,
  });
}

function InfoRow({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 py-2">
      <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
      <span className="w-28 shrink-0 text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{children}</span>
    </div>
  );
}

function BuildInfoSection() {
  const buildDate = new Date(BUILD_DATE);
  const formattedDate = buildDate.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="space-y-1">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Build Information
      </h3>
      <div className="divide-y divide-border rounded-lg border bg-card p-4">
        <InfoRow icon={Tag} label="Version">
          v{APP_VERSION}
        </InfoRow>
        <InfoRow icon={Calendar} label="Built">
          {formattedDate}
        </InfoRow>
        <InfoRow icon={GitCommitHorizontal} label="Commit">
          <ExternalLink
            href={COMMIT_URL}
            className="inline-flex items-center gap-1 font-mono text-primary hover:underline"
          >
            {GIT_COMMIT}
          </ExternalLink>
        </InfoRow>
      </div>
    </div>
  );
}

function ServerInfoSection() {
  const { data, isLoading, isError } = useSystemInfo();

  return (
    <div className="space-y-1">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        Server
      </h3>
      <div className="divide-y divide-border rounded-lg border bg-card p-4">
        {isLoading && (
          <p className="py-2 text-sm text-muted-foreground">Loading…</p>
        )}
        {isError && (
          <p className="py-2 text-sm text-danger-fg">Failed to load server info</p>
        )}
        {data && !data.nodeVersion && (
          <p className="py-2 text-sm text-muted-foreground">
            Server runtime details are visible to administrators.
          </p>
        )}
        {data?.nodeVersion && (
          <>
            <InfoRow icon={Clock} label="Uptime">
              {data.uptimeHuman}
            </InfoRow>
            <InfoRow icon={Server} label="Node.js">
              {data.nodeVersion}
            </InfoRow>
            <InfoRow icon={Server} label="Environment">
              <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium">
                {data.environment}
              </span>
            </InfoRow>
          </>
        )}
      </div>
    </div>
  );
}

function useChangelog() {
  return useQuery({
    queryKey: ['changelog'],
    queryFn: async () => latestReleases((await import('virtual:changelog')).default, RELEASE_LIMIT),
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });
}

function formatReleaseDate(date: string | null): string | null {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function ChangelogSection() {
  const { data: releases, isPending, isError } = useChangelog();
  if (!isPending && !isError && releases.length === 0) {
    return null;
  }

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Changelog
        </h3>
        <ExternalLink
          href={RELEASES_URL}
          className="touch-target inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          View full changelog on GitHub
        </ExternalLink>
      </div>
      {isPending ? (
        <div className="rounded-lg border bg-card p-4">
          <SettingsLoadingState label="Loading changelog…" />
        </div>
      ) : isError ? (
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">
            The changelog could not be loaded. Reload the page to try again.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border rounded-lg border bg-card">
          {releases.map((release, index) => {
            const date = formatReleaseDate(release.date);
            return (
              <details key={release.version} open={index === 0} className="group">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 py-2 [&::-webkit-details-marker]:hidden">
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                  <h4 className="text-sm font-semibold">v{release.version}</h4>
                  {date && <span className="text-sm text-muted-foreground">{date}</span>}
                  {index === 0 && (
                    <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium">Latest</span>
                  )}
                </summary>
                <div className="prose prose-sm dark:prose-invert max-w-none px-4 pb-4">
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={RELEASE_HEADINGS}>
                    {release.body}
                  </ReactMarkdown>
                </div>
              </details>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function AboutTab() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-2xl">
          🏠
        </div>
        <div>
          <h2 className="text-lg font-semibold">HomeDash</h2>
          <p className="text-sm text-muted-foreground">
            Customizable Home Lab Dashboard
          </p>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <BuildInfoSection />
        <ServerInfoSection />
      </div>

      <ChangelogSection />
    </div>
  );
}
