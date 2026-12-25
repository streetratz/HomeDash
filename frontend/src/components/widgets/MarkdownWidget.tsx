// T024: MarkdownWidget display — renders markdown content via react-markdown
// with remark-gfm for GitHub Flavored Markdown support.

import ReactMarkdown from 'react-markdown';
import { demotedHeadings } from '../../lib/markdownHeadings.js';
import remarkGfm from 'remark-gfm';
import { FileText } from 'lucide-react';
import type { WidgetDisplayProps } from './registry.js';
import { WidgetState } from './WidgetState.js';
import type { MarkdownConfig } from '../../state/dashboards.js';
import { ExternalLink } from '../ui/external-link.js';

// Tiles sit under the page h1, so a markdown "# Title" is announced as level 2.
const WIDGET_HEADINGS = demotedHeadings(1);

export function MarkdownWidget({ widget }: WidgetDisplayProps) {
  const config = (widget.config ?? {}) as Partial<MarkdownConfig>;
  const content = config.content ?? '';

  if (!content.trim()) {
    return (
      <WidgetState
        kind="unconfigured"
        icon={FileText}
        message="No content yet"
        detail="Open widget settings to write some Markdown."
        testId="markdown-widget-empty"
      />
    );
  }

  return (
    <div
      className="prose prose-sm dark:prose-invert max-w-none h-full overflow-y-auto p-2"
      data-testid="markdown-widget"
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          ...WIDGET_HEADINGS,
          // RD-01: Links open in new tab
          a: ({ node: _node, children, ...props }) => (
            <ExternalLink {...props} showIcon={false}>
              {children}
            </ExternalLink>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
