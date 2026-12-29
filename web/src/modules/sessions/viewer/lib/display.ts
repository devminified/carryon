import type { ContentBlock, TranscriptEntry } from './parse-transcript';

// Decides what the viewer draws. Claude Code writes its own bookkeeping
// into the same file as the conversation; those lines are not drawn. A
// type that is not listed here is still shown (CO-403: a future format
// degrades visibly, it never vanishes or crashes).
const INTERNAL_LINE_TYPES = new Set([
  'agent-name',
  'ai-title',
  'api-request',
  'api-request-blob',
  'api-request-route',
  'api-request-shape',
  'atis-latch',
  'attachment',
  'call-started',
  'file-history-delta',
  'file-history-snapshot',
  'last-prompt',
  'mode',
  'permission-mode',
  'pr-link',
  'queue-operation',
  'session-owner',
  'system',
  'tools-used',
]);

const INTERNAL_BLOCK_TYPES = new Set([
  'redacted_thinking',
  'tool_addition',
  'tool_reference',
  'tool_removal',
]);

function field(raw: unknown, key: string): string | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const value = (raw as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : null;
}

export function rawType(raw: unknown): string | null {
  return field(raw, 'type');
}

export type BlockView =
  | { kind: 'hidden' }
  | { kind: 'thinking'; text: string }
  | { kind: 'image' }
  | { kind: 'command'; name: string; args: string }
  | { kind: 'block'; block: ContentBlock };

const HIDDEN: BlockView = { kind: 'hidden' };

function tagValue(text: string, tag: string): string {
  const open = `<${tag}>`;
  const start = text.indexOf(open);
  const end = text.indexOf(`</${tag}>`, start + open.length);
  return start === -1 || end === -1 ? '' : text.slice(start + open.length, end).trim();
}

export function viewBlock(block: ContentBlock): BlockView {
  if (block.type === 'text') {
    const text = block.text.trimStart();
    if (text === '') return HIDDEN;
    // The wrapper tags Claude Code records around a slash command.
    if (text.startsWith('<command-name>') || text.startsWith('<command-message>')) {
      const name = tagValue(text, 'command-name');
      if (name) return { kind: 'command', name, args: tagValue(text, 'command-args') };
    }
    if (text.startsWith('<local-command-stdout>')) return HIDDEN;
    return { kind: 'block', block };
  }
  if (block.type === 'unknown') {
    const type = rawType(block.raw);
    if (type === 'image') return { kind: 'image' };
    if (type === 'thinking') {
      const thinking = field(block.raw, 'thinking')?.trim();
      return thinking ? { kind: 'thinking', text: thinking } : HIDDEN;
    }
    if (type && INTERNAL_BLOCK_TYPES.has(type)) return HIDDEN;
  }
  return { kind: 'block', block };
}

export function isHiddenEntry(entry: TranscriptEntry): boolean {
  if (entry.kind === 'summary') return false;
  if (entry.kind === 'unknown') {
    const type = rawType(entry.raw);
    return type !== null && INTERNAL_LINE_TYPES.has(type);
  }
  if (entry.isMeta) return true;
  if (entry.isCompactSummary) return false;
  // A tool_result is drawn inside its tool call, not on its own.
  return entry.blocks.every((b) => b.type === 'tool_result' || viewBlock(b).kind === 'hidden');
}
