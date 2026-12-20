/**
 * usePhotoFrame — manages photo manifest fetching, image preloading, and rotation.
 *
 * - Fetches manifest from backend by sourceId
 * - Preloads next image for smooth transitions
 * - Supports shuffle and sequential modes
 * - Returns current/next image URLs and rotation controls
 */

import { useQuery } from '@tanstack/react-query';
import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useAuthMe } from '../state/bootstrap.js';
import { publicScopePath, type PublicDataScope } from './useWeather.js';

// ── Types ────────────────────────────────────────────────────────────────────

export interface PhotoManifest {
  sourceId: string;
  images: string[];
  total: number;
  scannedAt: string;
}

export interface PhotoSource {
  id: string;
  name: string;
  type: 'folder' | 'url_list';
  config: { path?: string; recursive?: boolean; urls?: string[] };
  imageCount: number;
  lastScannedAt: string | null;
  createdAt: string;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Signed-in viewers read any source; logged-out viewers only the scoped public one. */
export type PhotoAccess = { authenticated: true; sourceId: string } | { authenticated: false; scope: PublicDataScope };

const ABSOLUTE_HTTP_URL = /^https?:\/\//i;

/**
 * URL-list manifests contain absolute URLs; folder manifests contain relative
 * paths. Deciding per key means callers cannot route one to the other (#35).
 */
export function buildImageUrl(access: PhotoAccess, imageKey: string): string {
  if (ABSOLUTE_HTTP_URL.test(imageKey)) return imageKey;
  const key = encodeURIComponent(imageKey);
  return access.authenticated
    ? `/api/photos/serve?sourceId=${encodeURIComponent(access.sourceId)}&key=${key}`
    : `/api/public/photos/${publicScopePath(access.scope)}/image?key=${key}`;
}

/** Filename without extension; tolerates raw `%` in folder keys (#35). */
export function captionFromKey(imageKey: string): string {
  const name = imageKey.split(/[\\/]/).pop() ?? '';
  let decoded = name;
  if (ABSOLUTE_HTTP_URL.test(imageKey)) {
    decoded = name.split(/[?#]/)[0] ?? '';
    try {
      decoded = decodeURIComponent(decoded);
    } catch {
      // Malformed escape: show the raw filename.
    }
  }
  return decoded.replace(/\.[^.]+$/, '');
}

function usePhotoAccess(sourceId: string | undefined, scope: PublicDataScope) {
  const auth = useAuthMe();
  const authenticated = auth.isSuccess && !!auth.data;
  const scopeKey = scope.kind === 'widget' ? scope.widgetId : scope.kind;
  const access = useMemo<PhotoAccess | null>(() => {
    if (!sourceId || auth.isLoading) return null;
    return authenticated ? { authenticated: true, sourceId } : { authenticated: false, scope };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- scopeKey tracks scope identity
  }, [sourceId, authenticated, auth.isLoading, scopeKey]);
  return access;
}

function shuffleArray<T>(arr: T[]): T[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  return shuffled;
}

// ── Hooks ────────────────────────────────────────────────────────────────────

function usePhotoManifest(access: PhotoAccess | null) {
  return useQuery<PhotoManifest>({
    queryKey: [
      'photo-manifest',
      access?.authenticated ? access.sourceId : access && publicScopePath(access.scope),
    ],
    queryFn: async () => {
      const url = access!.authenticated
        ? `/api/photos/manifest?sourceId=${encodeURIComponent(access!.sourceId)}`
        : `/api/public/photos/${publicScopePath(access!.scope)}/manifest`;
      const res = await fetch(url);
      if (!res.ok) {
        const body = (await res.json().catch(() => ({ error: `HTTP ${res.status}` }))) as { error?: string };
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      return (await res.json()) as PhotoManifest;
    },
    enabled: !!access,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 1,
  });
}

export function usePhotoSources() {
  return useQuery<{ sources: PhotoSource[] }>({
    queryKey: ['photo-sources'],
    queryFn: async () => {
      const res = await fetch('/api/admin/photos/sources');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as { sources: PhotoSource[] };
    },
    staleTime: 30_000,
  });
}

/**
 * Core rotation hook: manages current/next image, preloading, and auto-advance.
 */
export function usePhotoRotation(options: {
  sourceId: string | undefined;
  scope: PublicDataScope;
  intervalSeconds?: number;
  shuffle?: boolean;
  paused?: boolean;
}) {
  const { sourceId, scope, intervalSeconds = 30, shuffle = true, paused = false } = options;

  const access = usePhotoAccess(sourceId, scope);
  const { data: manifest } = usePhotoManifest(access);
  const preloadedRef = useRef<HTMLImageElement | null>(null);

  // Generate a stable identity for the manifest to detect changes
  const manifestKey = manifest?.images.length ? manifest.images.join(',') : '';

  // Derive image order from manifest
  const imageOrder = useMemo(() => {
    if (!manifest?.images.length) return [] as string[];
    return shuffle ? shuffleArray(manifest.images) : [...manifest.images];
    // eslint-disable-next-line react-hooks/exhaustive-deps -- manifestKey tracks manifest identity
  }, [manifestKey, shuffle]);

  // Use reducer pattern to avoid setState-in-effect for index reset
  const [rawIndex, setCurrentIndex] = useState(0);
  // Clamp index to valid range — effectively resets when manifest shrinks or changes
  const currentIndex = imageOrder.length > 0 ? rawIndex % imageOrder.length : 0;

  // Auto-advance timer
  useEffect(() => {
    if (paused || imageOrder.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % imageOrder.length);
    }, intervalSeconds * 1000);
    return () => clearInterval(timer);
  }, [imageOrder.length, intervalSeconds, paused]);

  // Preload next image
  useEffect(() => {
    if (imageOrder.length <= 1 || !access) return;
    const nextIdx = (currentIndex + 1) % imageOrder.length;
    const nextUrl = buildImageUrl(access, imageOrder[nextIdx]!);
    const img = new Image();
    img.src = nextUrl;
    preloadedRef.current = img;
  }, [currentIndex, imageOrder, access]);

  const currentKey = imageOrder[currentIndex];
  const currentUrl = access && currentKey ? buildImageUrl(access, currentKey) : null;

  const nextIndex = imageOrder.length > 1 ? (currentIndex + 1) % imageOrder.length : currentIndex;
  const nextKey = imageOrder[nextIndex];
  const nextUrl = access && nextKey ? buildImageUrl(access, nextKey) : null;

  const goNext = useCallback(() => {
    if (imageOrder.length > 1) {
      setCurrentIndex((prev) => (prev + 1) % imageOrder.length);
    }
  }, [imageOrder.length]);

  const goPrev = useCallback(() => {
    if (imageOrder.length > 1) {
      setCurrentIndex((prev) => (prev - 1 + imageOrder.length) % imageOrder.length);
    }
  }, [imageOrder.length]);

  // Extract caption from key (filename without extension)
  const caption = currentKey ? captionFromKey(currentKey) : null;

  return {
    currentUrl,
    nextUrl,
    caption,
    imageCount: imageOrder.length,
    totalImages: manifest?.total ?? 0,
    currentIndex,
    goNext,
    goPrev,
    isLoading: !manifest,
  };
}
