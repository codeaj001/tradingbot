import type { ReactNode } from "react";

interface ChatMarkdownProps {
  content: string;
  compact?: boolean;
  inverted?: boolean;
}

/**
 * Renders inline **bold**, `price/code`, and *italic* tokens safely without HTML injection.
 */
function renderInline(text: string, inverted: boolean): ReactNode[] {
  const tokens: ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith("**") && raw.endsWith("**")) {
      tokens.push(
        <strong
          key={key++}
          className={inverted ? "font-bold text-white" : "font-bold text-[#0B0D11]"}
        >
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push(
        <code
          key={key++}
          className={
            inverted
              ? "font-mono-num px-1 py-0.5 rounded bg-white/15 text-white text-[0.92em] font-semibold"
              : "font-mono-num px-1.5 py-0.5 rounded-md bg-[#EEF3FD] text-[#0B0D11] text-[0.92em] font-semibold"
          }
        >
          {raw.slice(1, -1)}
        </code>
      );
    } else if (raw.startsWith("*") && raw.endsWith("*")) {
      tokens.push(
        <em key={key++} className="italic">
          {raw.slice(1, -1)}
        </em>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

export function ChatMarkdown({ content, compact = false, inverted = false }: ChatMarkdownProps) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let bulletGroup: string[] = [];
  let orderedGroup: string[] = [];
  let blockKey = 0;

  const flushBullets = () => {
    if (bulletGroup.length === 0) return;
    const items = bulletGroup;
    bulletGroup = [];
    blocks.push(
      <ul key={`ul-${blockKey++}`} className={compact ? "space-y-1" : "space-y-1.5"}>
        {items.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2">
            <span
              aria-hidden="true"
              className={`mt-[7px] w-1.5 h-1.5 rounded-full shrink-0 ${
                inverted ? "bg-[#6495ED]" : "bg-[#6495ED]"
              }`}
            />
            <span className="min-w-0 flex-1">{renderInline(item, inverted)}</span>
          </li>
        ))}
      </ul>
    );
  };

  const flushOrdered = () => {
    if (orderedGroup.length === 0) return;
    const items = orderedGroup;
    orderedGroup = [];
    blocks.push(
      <ol key={`ol-${blockKey++}`} className={compact ? "space-y-1" : "space-y-1.5"}>
        {items.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2">
            <span className="font-mono-num text-[10px] font-bold text-[#4A7CE0] mt-[2px] shrink-0">
              {idx + 1}.
            </span>
            <span className="min-w-0 flex-1">{renderInline(item, inverted)}</span>
          </li>
        ))}
      </ol>
    );
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushBullets();
      flushOrdered();
      continue;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      flushOrdered();
      bulletGroup.push(bulletMatch[1]);
      continue;
    }

    const orderedMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      flushBullets();
      orderedGroup.push(orderedMatch[1]);
      continue;
    }

    flushBullets();
    flushOrdered();

    const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      blocks.push(
        <div
          key={`h-${blockKey++}`}
          className={`font-extrabold tracking-tight ${
            compact ? "text-[11px] uppercase text-[#4A7CE0] pt-0.5" : "text-xs uppercase text-[#4A7CE0] pt-1"
          }`}
        >
          {renderInline(headingMatch[1], inverted)}
        </div>
      );
      continue;
    }

    blocks.push(
      <p key={`p-${blockKey++}`} className="leading-relaxed">
        {renderInline(trimmed, inverted)}
      </p>
    );
  }

  flushBullets();
  flushOrdered();

  return <div className={compact ? "space-y-1.5" : "space-y-2"}>{blocks}</div>;
}
