import type { Components } from 'react-markdown';

const LEVELS = [1, 2, 3, 4, 5, 6] as const;

/**
 * react-markdown component overrides that lower user-authored heading levels
 * for assistive technology, so embedded markdown never claims the page h1.
 * The original tag is kept so the prose styling the author chose is unchanged.
 */
export function demotedHeadings(offset: number): Components {
  const map: Components = {};
  for (const level of LEVELS) {
    const Tag = `h${level}` as const;
    const DemotedHeading: NonNullable<Components[typeof Tag]> = ({ node: _node, ...props }) => (
      <Tag {...props} aria-level={Math.min(6, level + offset)} />
    );
    DemotedHeading.displayName = `DemotedH${level}`;
    map[Tag] = DemotedHeading;
  }
  return map;
}
