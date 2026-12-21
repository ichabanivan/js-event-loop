// Book-style explanation of the current example, from the prose after its code fence.
// shortcut: a tiny markdown subset (### headings, "1." and "-" lists, `code`, **bold**); add a parser if authors need more.
import type { ReactNode } from 'react';
import { useUi } from './useUi.ts';

/** `code` and **bold** spans inside a line of prose. */
function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) => {
    if (/^`[^`]+`$/.test(part))
      return (
        <code key={i} className="bg-surface-2 px-1 font-mono text-ink">
          {part.slice(1, -1)}
        </code>
      );
    if (/^\*\*[^*]+\*\*$/.test(part))
      return (
        <strong key={i} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    return part;
  });
}

const ORDERED = /^\d+\.\s+/;
const BULLET = /^-\s+/;

function Block({ text }: { text: string }) {
  const lines = text.split('\n');
  if (text.startsWith('### ')) {
    return <h3 className="mt-6 text-lead font-semibold text-ink">{inline(text.slice(4))}</h3>;
  }
  const list = (re: RegExp) => lines.every((l) => re.test(l));
  if (list(ORDERED) || list(BULLET)) {
    const ordered = list(ORDERED);
    const Tag = ordered ? 'ol' : 'ul';
    return (
      <Tag className={`flex flex-col gap-2 pl-6 text-muted ${ordered ? 'list-decimal' : 'list-disc'}`}>
        {lines.map((l, i) => (
          <li key={i}>{inline(l.replace(ordered ? ORDERED : BULLET, ''))}</li>
        ))}
      </Tag>
    );
  }
  return <p className="text-muted">{inline(lines.join(' '))}</p>;
}

export function Walkthrough({ title, text }: { title: string; text: string }) {
  const { walkthrough: copy } = useUi();
  return (
    <section aria-labelledby="walkthrough-title" className="mt-12 max-w-3xl">
      <h2 id="walkthrough-title" className="text-h3 font-semibold text-ink">
        {copy.title(title)}
      </h2>
      <p className="mt-2 text-muted">{copy.lead}</p>
      <div className="mt-4 flex flex-col gap-4 leading-relaxed">
        {text.split(/\n\s*\n/).map((block, i) => (
          <Block key={i} text={block.trim()} />
        ))}
      </div>
    </section>
  );
}
