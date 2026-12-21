/**
 * Pure helpers for the Sonos browse panel: build the service selector, pick the
 * default surface, and normalise library object ids.
 */

import type { LibraryItem, SonosMusicService } from '../../hooks/useSonos.js';

export interface BrowseService {
  id: string;
  label: string;
  browsable: boolean;
  kind: 'spotify' | 'radio' | 'library' | 'favorites';
  serviceName?: string;
  accountSerial?: number;
}

export interface BuildBrowseServicesInput {
  spotifyConnected: boolean;
  discoveredServices?: SonosMusicService[] | undefined;
}

function normaliseServiceName(value: string): string {
  const normalised = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_');

  return normalised === 'sonos' ? 'sonos_radio' : normalised;
}

export function sonosServiceNamesMatch(left: string, right: string): boolean {
  return normaliseServiceName(left) === normaliseServiceName(right);
}

/** Build usable browse surfaces from connected integrations and Sonos observations. */
export function buildBrowseServices(input: BuildBrowseServicesInput): BrowseService[] {
  const services: BrowseService[] = [];

  if (input.spotifyConnected) {
    services.push({
      id: 'spotify',
      label: 'Spotify',
      browsable: true,
      kind: 'spotify',
      serviceName: 'Spotify',
    });
  }

  services.push({
    id: 'library',
    label: 'Library',
    browsable: true,
    kind: 'library',
  });

  for (const discovered of input.discoveredServices ?? []) {
    if (
      input.spotifyConnected &&
      normaliseServiceName(discovered.name) === normaliseServiceName('Spotify')
    ) {
      continue;
    }

    if (discovered.accounts.length === 0) {
      services.push({
        id: `favorites:${discovered.id}`,
        label: discovered.name,
        browsable: true,
        kind: 'favorites',
        serviceName: discovered.name,
      });
      continue;
    }

    const hasNamedAccounts = discovered.accounts.some(
      (account) => account.label || account.nickname,
    );
    if (!hasNamedAccounts) {
      services.push({
        id: `favorites:${discovered.id}`,
        label: discovered.name,
        browsable: true,
        kind: 'favorites',
        serviceName: discovered.name,
      });
      continue;
    }

    for (const account of discovered.accounts) {
      services.push({
        id: `favorites:${discovered.id}:sn:${account.serialNumber}`,
        label: account.label ?? account.nickname ?? `${discovered.name} · Other`,
        browsable: true,
        kind: 'favorites',
        serviceName: discovered.name,
        accountSerial: account.serialNumber,
      });
    }
  }

  services.push({
    id: 'radio',
    label: 'Saved Stations',
    browsable: true,
    kind: 'radio',
  });

  return services;
}

export function splitMobileBrowseServices(services: BrowseService[]): {
  primary: BrowseService[];
  overflow: BrowseService[];
} {
  return {
    primary: services.slice(0, 3),
    overflow: services.slice(3),
  };
}

/** Select current account, then current provider, then the first usable surface. */
export function getDefaultService(
  services: BrowseService[],
  currentPlayingService?: string,
  currentAccountSerial?: number,
): string {
  if (currentPlayingService) {
    const normalised = normaliseServiceName(currentPlayingService);
    const accountMatch = services.find(
      (service) =>
        service.browsable &&
        service.accountSerial === currentAccountSerial &&
        service.serviceName &&
        normaliseServiceName(service.serviceName) === normalised,
    );
    if (accountMatch) return accountMatch.id;

    const match = services.find(
      (service) =>
        service.browsable &&
        service.serviceName &&
        normaliseServiceName(service.serviceName) === normalised,
    );
    if (match) return match.id;
  }

  return services.find((service) => service.browsable)?.id ?? 'library';
}

export function getLibraryObjectId(item: Pick<LibraryItem, 'uri' | 'objectId'>): string {
  if (item.objectId) return item.objectId;
  const hashIndex = item.uri.indexOf('#');
  const objectId = hashIndex >= 0 ? item.uri.slice(hashIndex + 1) : item.uri;
  if (objectId.startsWith('x-file-cifs://')) {
    return `S://${objectId.slice('x-file-cifs://'.length)}`;
  }
  return objectId;
}
