import { ImageIcon, Sparkles, User } from 'lucide-react';
import { rawType, viewBlock } from '../lib/display';
import type { ContentBlock, TranscriptEntry } from '../lib/parse-transcript';
import { Disclosure } from './disclosure';
import { MarkdownText } from './markdown-text';
import { ToolCall } from './tool-call';

type ToolResultBlock = Extract<ContentBlock, { type: 'tool_result' }>;

function RawJson({ value }: { value: unknown }) {
  return (
    <pre className="bg-muted text-muted-foreground overflow-x-auto rounded-md p-2 text-xs">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

function unrecognizedLabel(kind: string, raw: unknown): string {
  const type = rawType(raw);
  return type ? `Unrecognized ${kind} "${type}"` : `Unrecognized ${kind}`;
}

function Block({
  block,
  toolResults,
}: {
  block: ContentBlock;
  toolResults: Map<string, ToolResultBlock>;
}) {
  const view = viewBlock(block);
  switch (view.kind) {
    case 'hidden':
      return null;
    case 'thinking':
      return (
        <Disclosure label="Thinking">
          <div className="text-muted-foreground text-sm whitespace-pre-wrap">{view.text}</div>
        </Disclosure>
      );
    case 'image':
      return (
        <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
          <ImageIcon aria-hidden="true" className="size-3.5" />
          Image
        </p>
      );
    case 'command':
      return (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <code className="bg-muted rounded px-1.5 py-0.5 font-mono text-xs">{view.name}</code>
          {view.args && <span className="min-w-0 wrap-anywhere">{view.args}</span>}
        </p>
      );
    case 'block':
      break;
  }

  switch (view.block.type) {
    case 'text':
      return <MarkdownText text={view.block.text} />;
    case 'tool_use':
      return <ToolCall toolUse={view.block} result={toolResults.get(view.block.id) ?? null} />;
    case 'tool_result':
      // Only reachable for a *mixed* message (real text alongside a
      // result, see correlate.ts) — a pure-result message is filtered
      // out of the visible list entirely, its content already shown
      // via the paired ToolCall above.
      return null;
    case 'unknown':
      return (
        <Disclosure label={unrecognizedLabel('block', view.block.raw)}>
          <RawJson value={view.block.raw} />
        </Disclosure>
      );
  }
}

function isActivity(block: ContentBlock): boolean {
  const view = viewBlock(block);
  if (view.kind === 'hidden' || view.kind === 'thinking') return true;
  return view.kind === 'block' && view.block.type === 'tool_use';
}

export function EntryRow({
  entry,
  toolResults,
  showLabel,
}: {
  entry: TranscriptEntry;
  toolResults: Map<string, ToolResultBlock>;
  // false when the previous row has the same speaker
  showLabel: boolean;
}) {
  if (entry.kind === 'summary') {
    return (
      <div className="border-border text-muted-foreground my-2 rounded border border-dashed px-3 py-1.5 text-xs italic">
        {entry.summary}
      </div>
    );
  }

  if (entry.kind === 'unknown') {
    return (
      <div className="my-2">
        <Disclosure label={unrecognizedLabel('line', entry.raw)}>
          <RawJson value={entry.raw} />
        </Disclosure>
      </div>
    );
  }

  if (entry.isCompactSummary) {
    return (
      <div className="border-border my-3 rounded-lg border border-dashed px-2 py-1">
        <Disclosure label="Conversation summary">
          {entry.blocks.map((block, i) => (
            <Block key={i} block={block} toolResults={toolResults} />
          ))}
        </Disclosure>
      </div>
    );
  }

  const align = entry.role === 'user' ? 'items-end' : 'items-start';
  // Tool calls and thinking are the background of a conversation, so a
  // row holding nothing else gets no bubble of its own.
  const activityOnly = entry.blocks.every(isActivity);
  const bubble = entry.role === 'user' ? 'border-primary/30 bg-primary/5' : 'border-border bg-card';
  return (
    <div className={`flex flex-col ${showLabel ? 'pt-3' : 'pt-1'} ${align}`}>
      {showLabel && (
        <span className="text-muted-foreground mb-1 inline-flex items-center gap-1.5 text-xs font-medium">
          {entry.role === 'user' ? (
            <User aria-hidden="true" className="size-3.5" />
          ) : (
            <Sparkles aria-hidden="true" className="text-primary size-3.5" />
          )}
          {entry.role === 'user' ? 'Developer' : 'Claude'}
        </span>
      )}
      <div
        className={`max-w-full min-w-0 sm:max-w-3xl ${
          activityOnly ? 'w-full' : `rounded-lg border px-3 py-2 ${bubble}`
        }`}
      >
        {entry.blocks.map((block, i) => (
          <Block key={i} block={block} toolResults={toolResults} />
        ))}
      </div>
    </div>
  );
}
