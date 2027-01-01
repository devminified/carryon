'use client';

import { useState } from 'react';
import {
  Bot,
  ChevronDown,
  ChevronRight,
  FileText,
  Globe,
  Pencil,
  Search,
  Terminal,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { rawType } from '../lib/display';
import type { ContentBlock } from '../lib/parse-transcript';
import { summarizeToolCall } from '../lib/tool-summary';
import { Button } from '@/shared/ui/button';
import { DiffView } from './diff-view';
import { HighlightedPre } from './highlighted-text';

type ToolUseBlock = Extract<ContentBlock, { type: 'tool_use' }>;
type ToolResultBlock = Extract<ContentBlock, { type: 'tool_result' }>;

const TOOL_ICONS: Record<string, LucideIcon> = {
  Read: FileText,
  Edit: Pencil,
  Write: Pencil,
  Bash: Terminal,
  Grep: Search,
  Glob: Search,
  WebFetch: Globe,
  Task: Bot,
};

function resultText(content: ToolResultBlock['content']): string {
  if (typeof content === 'string') return content;
  return content
    .map((b) => {
      if (b.type === 'text') return b.text;
      // never print an image's base64
      return b.type === 'unknown' && rawType(b.raw) === 'image' ? '[image]' : JSON.stringify(b);
    })
    .join('\n');
}

export function ToolCall({
  toolUse,
  result,
}: {
  toolUse: ToolUseBlock;
  result: ToolResultBlock | null;
}) {
  const [open, setOpen] = useState(false);
  const summary = summarizeToolCall(toolUse, result);
  const ToolIcon = TOOL_ICONS[toolUse.name] ?? Wrench;
  const isEdit =
    toolUse.name === 'Edit' &&
    typeof toolUse.input.old_string === 'string' &&
    typeof toolUse.input.new_string === 'string';

  return (
    <div className="border-border/60 bg-background my-1 w-full overflow-hidden rounded-md border">
      <Button
        type="button"
        variant="ghost"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="text-muted-foreground h-auto w-full justify-start gap-2 rounded-none px-2 py-1 text-left text-xs font-normal"
      >
        {open ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
        <ToolIcon aria-hidden="true" />
        <span title={summary} className="min-w-0 truncate font-mono">
          {summary}
        </span>
        {result?.isError && (
          <span className="bg-destructive/10 text-destructive dark:bg-destructive/20 shrink-0 rounded px-1.5">
            error
          </span>
        )}
        {!result && <span className="shrink-0">running…</span>}
      </Button>
      {open && (
        <div className="border-border border-t p-2">
          {isEdit ? (
            <DiffView
              oldText={toolUse.input.old_string as string}
              newText={toolUse.input.new_string as string}
            />
          ) : (
            <>
              <p className="text-muted-foreground mb-1 text-xs font-semibold">Input</p>
              <HighlightedPre text={JSON.stringify(toolUse.input, null, 2)} />
            </>
          )}
          {result && (
            <>
              <p className="text-muted-foreground mt-2 mb-1 text-xs font-semibold">Output</p>
              <HighlightedPre text={resultText(result.content)} />
            </>
          )}
        </div>
      )}
    </div>
  );
}
