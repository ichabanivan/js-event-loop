// CodeMirror 6, loaded lazily. Read-only with the running line highlighted while stepping; editable in Edit mode.
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { EditorView } from 'codemirror';
import type { Compartment, StateEffectType } from '@codemirror/state';
import { useUi } from './useUi.ts';

interface Props {
  code: string;
  editing: boolean;
  /** 1-based line to highlight; 0 = none. */
  line: number;
  onChange: (code: string) => void;
  onRun: () => void;
  /** The last run failed: the editor points at the first line it cannot parse. */
  failed?: boolean;
}

interface Cm {
  view: EditorView;
  readOnly: Compartment;
  setLine: StateEffectType<number>;
  readOnlyOf: (ro: boolean) => import('@codemirror/state').Extension;
  /** 1-based line of the first syntax error, 0 if the code parses. */
  errorLine: () => number;
}

export function CodeEditor({ code, editing, line, onChange, onRun, failed = false }: Props) {
  const { editor: editorText } = useUi();
  const host = useRef<HTMLDivElement>(null);
  const cm = useRef<Cm | null>(null);
  const [ready, setReady] = useState(false);
  const [focused, setFocused] = useState(false);
  const latest = useRef({ onChange, onRun });
  latest.current = { onChange, onRun };

  useEffect(() => {
    let disposed = false;
    void (async () => {
      const [{ EditorView, basicSetup }, { javascript }, state, view, { indentWithTab }, language, { tags }] =
        await Promise.all([
          import('codemirror'),
          import('@codemirror/lang-javascript'),
          import('@codemirror/state'),
          import('@codemirror/view'),
          import('@codemirror/commands'),
          import('@codemirror/language'),
          import('@lezer/highlight'),
        ]);
      if (disposed || !host.current) return;
      const { Compartment, EditorState, Prec, StateEffect, StateField } = state;
      const { Decoration, keymap } = view;

      const setLine = StateEffect.define<number>();
      const runLine = Decoration.line({ class: 'cm-run-line' });
      const lineField = StateField.define({
        create: () => Decoration.none,
        update(deco, tr) {
          for (const e of tr.effects) {
            if (!e.is(setLine)) continue;
            const n = e.value;
            return n > 0 && n <= tr.state.doc.lines
              ? Decoration.set([runLine.range(tr.state.doc.line(n).from)])
              : Decoration.none;
          }
          return tr.docChanged ? Decoration.none : deco;
        },
        provide: (f) => EditorView.decorations.from(f),
      });

      const highlight = language.HighlightStyle.define([
        {
          tag: [tags.keyword, tags.controlKeyword, tags.moduleKeyword],
          color: 'var(--accent)',
          fontWeight: '600',
        },
        { tag: [tags.string, tags.special(tags.string)], color: 'var(--io)' },
        { tag: [tags.number, tags.bool, tags.null], color: 'var(--macro)' },
        { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], color: 'var(--micro)' },
        { tag: tags.comment, color: 'var(--muted)', fontStyle: 'italic' },
      ]);

      const theme = EditorView.theme({
        '&': {
          maxHeight: 'var(--code-max-height)',
          backgroundColor: 'var(--surface)',
          color: 'var(--ink)',
          fontSize: 'var(--text-code)',
        },
        '.cm-scroller': {
          overflow: 'auto',
          fontFamily: 'var(--font-mono)',
          lineHeight: 'var(--code-leading)',
        },
        '.cm-content': { caretColor: 'var(--accent)' },
        '&.cm-focused': { outline: '2px solid var(--accent)', outlineOffset: '2px' },
        '.cm-gutters': {
          backgroundColor: 'var(--surface)',
          color: 'var(--muted)',
          borderRight: '1px solid var(--line)',
        },
        '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'transparent' },
        '.cm-run-line': {
          backgroundColor: 'var(--accent-wash-strong)',
          boxShadow: 'inset 4px 0 var(--accent)',
          fontWeight: '600',
        },
        // syntax colours drop under 4.5:1 on the tint, so the running line is set in ink
        '.cm-run-line span': { color: 'var(--ink)' },
        '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': {
          backgroundColor: 'var(--accent-wash-strong) !important',
        },
        '.cm-cursor': { borderLeftColor: 'var(--accent)' },
      });

      const readOnly = new Compartment();
      const readOnlyOf = (ro: boolean) => EditorState.readOnly.of(ro);
      const v = new EditorView({
        parent: host.current,
        doc: code,
        extensions: [
          Prec.highest(
            keymap.of([
              { key: 'Mod-Enter', run: (v) => !v.state.readOnly && (latest.current.onRun(), true) },
            ]),
          ),
          basicSetup,
          keymap.of([indentWithTab]),
          javascript(),
          language.syntaxHighlighting(highlight),
          theme,
          EditorView.lineWrapping,
          lineField,
          readOnly.of(readOnlyOf(!editing)),
          EditorView.contentAttributes.of({ 'aria-label': editorText.aria, tabindex: '0' }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) latest.current.onChange(u.state.doc.toString());
            if (u.focusChanged) setFocused(u.view.hasFocus);
          }),
        ],
      });
      const errorLine = () => {
        let at = -1;
        language.ensureSyntaxTree(v.state, v.state.doc.length, 100)?.iterate({
          enter: (n) => (at < 0 && n.type.isError ? ((at = n.from), false) : at < 0),
        });
        return at < 0 ? 0 : v.state.doc.lineAt(at).number;
      };
      cm.current = { view: v, readOnly, setLine, readOnlyOf, errorLine };
      // In the same task as the editor's first layout, so no frame shows the placeholder and the editor together.
      flushSync(() => setReady(true));
    })();
    return () => {
      disposed = true;
      cm.current?.view.destroy();
      cm.current = null;
    };
  }, []); // mount only; props are synced below

  // External code changes (example switch) replace the document.
  useEffect(() => {
    const c = cm.current;
    if (!c) return;
    const doc = c.view.state.doc.toString();
    if (doc !== code) c.view.dispatch({ changes: { from: 0, to: doc.length, insert: code } });
  }, [code, ready]);

  useEffect(() => {
    const c = cm.current;
    if (c) c.view.dispatch({ effects: c.readOnly.reconfigure(c.readOnlyOf(!editing)) });
  }, [editing, ready]);

  // Highlight the running line and scroll the editor (only the editor) to it.
  useEffect(() => {
    const c = cm.current;
    if (!c) return;
    const n = editing ? 0 : line;
    c.view.dispatch({ effects: c.setLine.of(n) });
    if (n < 1 || n > c.view.state.doc.lines) return;
    const block = c.view.lineBlockAt(c.view.state.doc.line(n).from);
    const sc = c.view.scrollDOM;
    if (block.top < sc.scrollTop || block.bottom > sc.scrollTop + sc.clientHeight)
      sc.scrollTo({ top: block.top - sc.clientHeight / 2 + block.height / 2 });
  }, [line, editing, ready]);

  const badLine = failed && ready ? (cm.current?.errorLine() ?? 0) : 0;

  return (
    <div>
      <div ref={host} className="min-h-40 border border-line">
        {!ready && (
          // Same text box and wrapping as the editor, so nothing below moves when it mounts.
          // shortcut: gutter widths measured for 1- and 2-digit line numbers; re-measure if examples pass 99 lines.
          <pre
            className="max-h-(--code-max-height) overflow-hidden py-1 pr-0.5 font-mono text-code leading-(--code-leading) break-words wrap-anywhere whitespace-break-spaces text-ink"
            style={{ paddingLeft: code.split('\n').length < 10 ? 37 : 42 }}
          >
            {code}
          </pre>
        )}
      </div>
      <p className="mt-2 min-h-5 font-mono text-label text-muted" aria-live="polite">
        {badLine ? editorText.errorLine(badLine) : focused ? editorText.leaveHint : ''}
      </p>
    </div>
  );
}
