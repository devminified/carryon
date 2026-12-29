import { describe, expect, it } from 'vitest';
import { visibleEntries } from './correlate';
import { viewBlock } from './display';
import { parseTranscript } from './parse-transcript';

function parse(...lines: unknown[]) {
  return parseTranscript(lines.map((l) => JSON.stringify(l)).join('\n'));
}

function message(content: unknown, extra: Record<string, unknown> = {}) {
  return { type: 'user', message: { role: 'user', content }, ...extra };
}

describe('what the viewer draws', () => {
  it('hides internal lines but keeps types it has never seen', () => {
    const entries = parse(
      { type: 'mode', mode: 'normal' },
      { type: 'permission-mode', permissionMode: 'auto' },
      { type: 'file-history-snapshot', snapshot: {} },
      { type: 'something_from_the_future' },
      message('hello'),
    );
    expect(visibleEntries(entries).map((e) => e.kind)).toEqual(['unknown', 'message']);
  });

  it('hides meta messages and messages with nothing to show', () => {
    const entries = parse(
      message('caveat', { isMeta: true }),
      message([{ type: 'thinking', thinking: '', signature: 'abc' }]),
      message('<local-command-stdout>done</local-command-stdout>'),
    );
    expect(visibleEntries(entries)).toEqual([]);
  });

  it('keeps compaction summaries', () => {
    const entries = parse(message('the story so far', { isCompactSummary: true }));
    expect(visibleEntries(entries)).toHaveLength(1);
  });

  it('reads slash commands, thinking and images', () => {
    expect(
      viewBlock({
        type: 'text',
        text: '<command-name>/compact</command-name><command-args>now</command-args>',
      }),
    ).toEqual({ kind: 'command', name: '/compact', args: 'now' });
    expect(viewBlock({ type: 'unknown', raw: { type: 'thinking', thinking: 'hm' } })).toEqual({
      kind: 'thinking',
      text: 'hm',
    });
    expect(viewBlock({ type: 'unknown', raw: { type: 'image', source: {} } })).toEqual({
      kind: 'image',
    });
  });
});
