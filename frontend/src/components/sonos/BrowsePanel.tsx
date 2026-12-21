/**
 * Browse panel for the fullscreen Sonos controller.
 * Service selector: connected integrations | Library | discovered Sonos providers | Saved Stations.
 * Plays content on Sonos via node-sonos GenerateMetadata (spotify:, radio: URIs).
 */

import { useState, useMemo } from 'react';
import { Music, ListMusic, Search, Radio, Disc3, User, Tag } from 'lucide-react';
import { useSonosServices } from '../../hooks/useSonos.js';
import { useSpotifyStatus } from '../../hooks/useSpotify.js';
import type { SpotifyLibraryType } from '../../hooks/useSpotify.js';
import {
  buildBrowseServices,
  getDefaultService,
  splitMobileBrowseServices,
} from './browseServices.js';
import type { BrowseService } from './browseServices.js';
import { Empty } from './browseShared.js';
import type { BrowseAccent } from './browseShared.js';
import { SearchTab, SpotifyLibraryTab } from './SpotifyBrowseTabs.js';
import { LibraryTab } from './LibraryTab.js';
import { RadioTab, ServiceFavoritesTab } from './SonosFavoritesTabs.js';

interface BrowsePanelProps {
  groupId: string | null;
  householdId?: string | undefined;
  currentService?: string | undefined;
  currentAccountSerial?: number | undefined;
  accent: BrowseAccent;
}

// ─── Service icon helper ────────────────────────────────────────────────────

function ServiceIcon({ kind, className }: { kind: BrowseService['kind']; className?: string }) {
  switch (kind) {
    case 'spotify':
      return <Music className={className} />;
    case 'radio':
      return <Radio className={className} />;
    case 'library':
      return <Disc3 className={className} />;
    case 'favorites':
      return <Tag className={className} />;
  }
}

// ─── Main BrowsePanel (T042, T044, T045) ────────────────────────────────────

export function BrowsePanel({
  groupId,
  householdId,
  currentService,
  currentAccountSerial,
  accent,
}: BrowsePanelProps) {
  const spotifyStatus = useSpotifyStatus();
  const spotifyConnected = spotifyStatus.data?.connected ?? false;
  const { data: discoveredServices } = useSonosServices();

  const services = useMemo(
    () =>
      buildBrowseServices({
        spotifyConnected,
        discoveredServices: discoveredServices?.services,
      }),
    [discoveredServices?.services, spotifyConnected],
  );

  const browsable = useMemo(() => services.filter((s) => s.browsable), [services]);
  const mobileServices = useMemo(() => splitMobileBrowseServices(browsable), [browsable]);
  const mobilePrimaryIds = useMemo(
    () => new Set(mobileServices.primary.map((service) => service.id)),
    [mobileServices.primary],
  );

  const defaultService = useMemo(
    () => getDefaultService(services, currentService, currentAccountSerial),
    [services, currentAccountSerial, currentService],
  );

  const [selectedService, setSelectedService] = useState<string | null>(null);
  const activeService =
    selectedService && services.some((service) => service.id === selectedService)
      ? selectedService
      : defaultService;
  const activeServiceConfig = services.find((service) => service.id === activeService);

  const [spotifySubTab, setSpotifySubTab] = useState<'search' | SpotifyLibraryType>('search');

  return (
    <div className="flex flex-col h-full">
      {/* Service selector — browsable services as buttons (T042) */}
      <div
        aria-label="Music services"
        className="-mx-1 mb-2 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-hide"
      >
        {browsable.map((s) => (
          <button
            key={s.id}
            onClick={() => setSelectedService(s.id)}
            aria-pressed={s.id === activeService}
            className={`${mobilePrimaryIds.has(s.id) ? 'flex' : 'hidden sm:flex'} min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.97] sm:flex-none sm:justify-start sm:px-3 ${
              s.id === activeService
                ? `${accent.text} bg-foreground/[0.10] ring-1 ring-border`
                : 'bg-foreground/[0.05] text-muted-foreground can-hover:hover:bg-foreground/[0.08] can-hover:hover:text-foreground'
            }`}
          >
            <ServiceIcon kind={s.kind} className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{s.label}</span>
          </button>
        ))}
        {mobileServices.overflow.length > 0 && (
          <label
            className={`relative flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium sm:hidden ${
              mobileServices.overflow.some((service) => service.id === activeService)
                ? `${accent.text} bg-foreground/[0.10] ring-1 ring-border`
                : 'bg-foreground/[0.05] text-muted-foreground'
            }`}
          >
            <Tag className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">More</span>
            <select
              aria-label="More Sonos services"
              value={
                mobileServices.overflow.some((service) => service.id === activeService)
                  ? activeService
                  : ''
              }
              onChange={(event) => setSelectedService(event.target.value)}
              className="absolute inset-0 cursor-pointer opacity-0"
            >
              <option value="" disabled>
                More Sonos services
              </option>
              {mobileServices.overflow.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.label}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {discoveredServices?.completeness === 'observed' &&
        discoveredServices.services.length > 0 && (
          <p className="mb-3 hidden text-[10px] text-muted-foreground sm:block">
            Services are inferred from Sonos favorites and recent playback.
          </p>
        )}

      {/* Spotify sub-tabs when Spotify is selected */}
      {activeService === 'spotify' && spotifyConnected && (
        <div
          aria-label="Spotify sections"
          className="-mx-1 mb-3 flex snap-x snap-mandatory gap-1 overflow-x-auto px-1 pb-1 scrollbar-hide"
        >
          {(
            [
              ['search', 'Search', Search],
              ['playlists', 'Playlists', ListMusic],
              ['albums', 'Albums', Disc3],
              ['artists', 'Artists', User],
              ['tracks', 'Tracks', Music],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setSpotifySubTab(id)}
              className={`flex min-h-11 shrink-0 snap-start items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.97] ${
                spotifySubTab === id
                  ? `${accent.text} bg-foreground/[0.08]`
                  : 'text-muted-foreground can-hover:hover:bg-foreground/[0.04] can-hover:hover:text-foreground'
              }`}
            >
              <Icon className="h-3 w-3" />
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Content area (T044) */}
      <div className="flex-1 overflow-y-auto scrollbar-hide">
        {!activeServiceConfig && (
          <Empty message="No browsable services found. Add a Sonos Favorite or connect Spotify." />
        )}
        {activeService === 'spotify' && spotifyConnected && spotifySubTab === 'search' && (
          <SearchTab groupId={groupId} accent={accent} />
        )}
        {activeService === 'spotify' && spotifyConnected && spotifySubTab !== 'search' && (
          <SpotifyLibraryTab groupId={groupId} accent={accent} type={spotifySubTab} />
        )}
        {activeService === 'library' && <LibraryTab groupId={groupId} accent={accent} />}
        {activeService === 'radio' && <RadioTab groupId={groupId} accent={accent} />}
        {activeServiceConfig?.kind === 'favorites' && (
          <ServiceFavoritesTab
            groupId={groupId}
            householdId={householdId}
            service={activeServiceConfig}
            accent={accent}
          />
        )}
      </div>
    </div>
  );
}
