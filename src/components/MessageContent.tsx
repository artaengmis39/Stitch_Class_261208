import type { ReactNode } from 'react';

function renderInlineBold(text: string): ReactNode[] {
  const segments = text.split(/(\*\*[^*]+\*\*)/g);
  return segments.map((seg, idx) => {
    if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
      return <strong key={idx}>{seg.slice(2, -2)}</strong>;
    }
    return <span key={idx}>{seg}</span>;
  });
}

interface MessageContentProps {
  content: string;
  isUser: boolean;
}

export function MessageContent({ content, isUser }: MessageContentProps) {
  if (isUser) {
    return (
      <p className="font-body text-body-md text-light-on-primary text-pretty whitespace-pre-wrap">
        {content}
      </p>
    );
  }

  const lines = content.split('\n');
  const blocks: Array<{ type: 'p'; text: string } | { type: 'ul'; items: string[] }> = [];
  let currentList: string[] = [];

  const flushList = () => {
    if (currentList.length > 0) {
      blocks.push({ type: 'ul', items: currentList });
      currentList = [];
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList();
      continue;
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      currentList.push(trimmed.slice(2).trim());
    } else {
      flushList();
      blocks.push({ type: 'p', text: trimmed });
    }
  }
  flushList();

  return (
    <div className="flex flex-col gap-gutter-sm">
      {blocks.map((block, index) => {
        if (block.type === 'ul') {
          return (
            <ul
              key={index}
              className="flex flex-col gap-gutter-xs pl-4 list-disc text-light-on-surface-variant font-body text-body-md"
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInlineBold(item)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index} className="font-body text-body-md text-light-on-surface text-pretty">
            {renderInlineBold(block.text)}
          </p>
        );
      })}
    </div>
  );
}
