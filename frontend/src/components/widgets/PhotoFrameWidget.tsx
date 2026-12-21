/**
 * PhotoFrameWidget — rotating photo slideshow with crossfade transitions.
 *
 * Features:
 * - Smooth crossfade between two layered images
 * - Configurable fit mode (cover/contain/fill)
 * - Optional filename caption overlay
 * - Pause-on-hover support
 * - Pre-loads next image for seamless transitions
 */

import { useState } from 'react';
import { Image as ImageIcon, ImageOff } from 'lucide-react';
import type { WidgetDisplayProps } from './registry.js';
import { WidgetState } from './WidgetState.js';
import type { PhotoFrameConfig } from '../../state/dashboards.js';
import { usePhotoRotation } from '../../hooks/usePhotoFrame.js';

const FIT_CLASSES: Record<string, string> = {
  cover: 'object-cover',
  contain: 'object-contain',
  fill: 'object-fill',
};

export function PhotoFrameWidget({ widget }: WidgetDisplayProps) {
  const config = (widget.config ?? {}) as Partial<PhotoFrameConfig>;
  const [isPaused, setIsPaused] = useState(false);

  const {
    currentUrl,
    nextUrl,
    caption,
    imageCount,
    isLoading,
    isError,
    isRetrying,
    retry,
  } = usePhotoRotation({
    sourceId: config.sourceId,
    scope: { kind: 'widget', widgetId: widget.id },
    intervalSeconds: config.intervalSeconds ?? 30,
    shuffle: config.shuffle ?? true,
    paused: isPaused,
  });

  const fitClass = FIT_CLASSES[config.fitMode ?? 'cover'] ?? 'object-cover';
  const showCaption = config.showCaption ?? false;
  const useCrossfade = (config.transition ?? 'crossfade') === 'crossfade';

  if (!config.sourceId) {
    return (
      <WidgetState
        kind="unconfigured"
        icon={ImageIcon}
        message="No photo source set up"
        detail="Open widget settings to choose one."
      />
    );
  }

  if (isLoading) {
    return (
      <WidgetState kind="loading" message="Loading photos…" />
    );
  }

  if (isError) {
    return (
      <WidgetState
        kind="error"
        message="Couldn’t load photos"
        onRetry={() => void retry()}
        retrying={isRetrying}
        testId="photo-frame-error"
      />
    );
  }

  if (imageCount === 0) {
    return (
      <WidgetState kind="empty" icon={ImageOff} message="No photos in this source" />
    );
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-media/20 [[data-auto-height]_&]:aspect-[4/3] [[data-auto-height]_&]:h-auto"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Current image */}
      {currentUrl && (
        <img
          key={currentUrl}
          src={currentUrl}
          alt={caption ?? 'Photo'}
          className={`absolute inset-0 h-full w-full ${fitClass} ${useCrossfade ? 'animate-fade-in' : ''}`}
          loading="eager"
        />
      )}

      {/* Preload next image (hidden) */}
      {nextUrl && nextUrl !== currentUrl && (
        <img
          src={nextUrl}
          alt=""
          className="hidden"
          loading="eager"
        />
      )}

      {/* Caption overlay */}
      {showCaption && caption && (
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-media/60 to-transparent px-3 py-2">
          <p className="truncate text-xs text-media-fg/90">{caption}</p>
        </div>
      )}
    </div>
  );
}
