import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";

import { cn } from "@/lib/utils";

interface SliderProps
  extends React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> {
  /** Accent colour applied to the filled range and thumb border */
  accentColor?: string;
  /** Track height variant */
  trackSize?: "xs" | "sm" | "md";
  /** Thumb diameter variant */
  thumbSize?: "xs" | "sm" | "md";
  /**
   * `default` follows the theme. `media` is the white-on-dark look for media
   * players, which stay dark in both themes.
   */
  variant?: "default" | "media";
}

const variantStyles = {
  default: { track: "bg-primary/20", range: "bg-primary", thumb: "border-2 border-primary bg-background" },
  media: { track: "bg-media-fg/10", range: "bg-media-fg/30", thumb: "bg-media-fg" },
} as const;

const trackSizeMap = { xs: "h-0.5", sm: "h-1", md: "h-1.5" } as const;
const thumbSizeMap = {
  xs: "h-2 w-2",
  sm: "h-3 w-3",
  md: "h-4 w-4",
} as const;

const Slider = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  SliderProps
>(
  (
    {
      className,
      accentColor,
      trackSize = "sm",
      thumbSize = "sm",
      variant = "default",
      ...props
    },
    ref,
  ) => (
    <SliderPrimitive.Root
      ref={ref}
      className={cn(
        "relative flex w-full touch-none select-none items-center",
        className,
      )}
      {...props}
    >
      <SliderPrimitive.Track
        className={cn(
          "relative w-full grow overflow-hidden rounded-full",
          variantStyles[variant].track,
          trackSizeMap[trackSize],
        )}
      >
        <SliderPrimitive.Range
          className={cn("absolute h-full rounded-full", variantStyles[variant].range)}
          style={accentColor ? { backgroundColor: accentColor } : undefined}
        />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        className={cn(
          "block rounded-full shadow-md transition-[color,transform] duration-150 ease-out active:scale-90",
          variantStyles[variant].thumb,
          "disabled:pointer-events-none disabled:opacity-50",
          thumbSizeMap[thumbSize],
        )}
      />
    </SliderPrimitive.Root>
  ),
);
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };
export type { SliderProps };
