import { useEffect, useId, useRef, useState } from 'react';
import { Clock3, Copy, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import type { UserSettings } from '@/src/types';
import { escalationTimezoneOf } from '@/src/lib/customization';
import { convertTimeApi } from '@/src/lib/gemini/timeConverter';
import {
  getTimeZone, MAX_TIME_NOTE_LENGTH, resolveWallTime, zonedTime, type TimePreview, type TimeZone,
} from '@/shared/timeConverter';
import { PageHeader } from '@/src/components/PageHeader';
import { Button } from '@/src/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/src/components/ui/dialog';
import { Input } from '@/src/components/ui/input';
import { Segmented } from '@/src/components/ui/segmented';
import { Textarea } from '@/src/components/ui/textarea';

interface TimeConverterProps {
  isOpen: boolean;
  onClose: () => void;
  initialText: string;
  userSettings: UserSettings;
  selectedModel: string;
}

const SOURCE_KEY = 'case_assistant_time_source';
const utc = getTimeZone('UTC')!;
const local = getTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone) ?? utc;
const referenceZones = local.name === utc.name ? [utc] : [utc, local];
const zones = [...new Set(['UTC', local.name, ...(Intl.supportedValuesOf?.('timeZone') ?? [])])];

function savedSource() {
  try {
    return getTimeZone(localStorage.getItem(SOURCE_KEY) ?? '') ?? local;
  } catch {
    return local;
  }
}

function CopyButton({ text, label }: { text: string; label: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copied');
    } catch {
      toast.error('Could not copy. Select the text and copy it manually.');
    }
  }
  return <Button variant="outline" size="sm" onClick={copy}><Copy />{label}</Button>;
}

function ManualResults({ date, time, source, target }: {
  date: string; time: string; source: TimeZone; target: TimeZone;
}) {
  let instants: number[];
  try {
    instants = resolveWallTime(date, time, source);
  } catch {
    return <p role="alert" className="text-danger">Enter a valid date and time.</p>;
  }
  if (!instants.length) {
    return <p role="alert" className="text-warn">This time does not exist in {source.name} because the clock moves forward. Choose another time.</p>;
  }
  const comparisons = referenceZones.filter(zone => zone.name !== target.name && zone.name !== source.name);
  return (
    <div aria-live="polite" className="space-y-2">
      {instants.length > 1 && <p className="text-warn">The clock moves back. This time occurs twice:</p>}
      {instants.map(instant => {
        const result = zonedTime(instant, target).text;
        return (
          <div key={instant} className="space-y-1 rounded-xl border border-border bg-muted/50 p-3 tabular-nums [overflow-wrap:anywhere]">
            <p className="text-xs text-muted-foreground">From {zonedTime(instant, source).text}</p>
            <div className="flex items-center justify-between gap-2">
              <strong className="font-semibold">{result}</strong>
              <CopyButton text={result} label="Copy" />
            </div>
            {comparisons.map(zone => <p key={zone.name} className="text-xs text-muted-foreground">{zonedTime(instant, zone).text}</p>)}
          </div>
        );
      })}
    </div>
  );
}

function Notes({ initialText, selectedModel, target }: Pick<TimeConverterProps, 'initialText' | 'selectedModel'> & {
  target: TimeZone | null;
}) {
  const [text, setText] = useState(initialText);
  const [preview, setPreview] = useState<TimePreview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    setPreview(null);
    setError('');
    setBusy(false);
    return () => request.current?.abort();
  }, [target?.name]);

  function edit(value: string) {
    setText(value);
    setPreview(null);
    setError('');
  }

  async function convert() {
    if (!target || busy || !text.trim() || text.length > MAX_TIME_NOTE_LENGTH) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError('');
    setPreview(null);
    try {
      const result = await convertTimeApi(text, target.name, selectedModel, controller.signal);
      if (!controller.signal.aborted) setPreview(result);
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Could not convert the notes.');
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const tooLong = text.length > MAX_TIME_NOTE_LENGTH;
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium">Original notes</span>
        {!text && <Button variant="ghost" size="sm" onClick={() => edit('Doors open 2027-05-08 09:15 Europe/Lisbon.\nBreak around noon.')}>Use example</Button>}
      </div>
      <Textarea aria-label="Original notes" placeholder="Paste notes with dates, times and time zones…" rows={5}
        value={text} readOnly={busy} onChange={e => edit(e.target.value)} />
      <p className="text-xs text-muted-foreground">Convert notes sends this text to the selected AI model to find timestamps. Unclear times are left as written. Review the preview before copying.</p>
      {tooLong && <p role="alert" className="text-danger">Shorten the notes to {MAX_TIME_NOTE_LENGTH.toLocaleString()} characters or fewer.</p>}
      <Button onClick={convert} disabled={!target || !text.trim() || busy || tooLong}>
        {busy ? <Loader2 className="animate-spin" /> : <Sparkles />}{busy ? 'Converting…' : 'Convert notes'}
      </Button>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {preview && (preview.conversions.length === 0 ? (
        <p role="status" className="text-muted-foreground">No unambiguous timestamps found. Include a year, time and zone.</p>
      ) : (
        <section className="space-y-2 border-t border-border pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-medium">Preview · {preview.conversions.length} converted</h2>
            <CopyButton text={preview.convertedText} label="Copy notes" />
          </div>
          <Textarea aria-label="Converted notes" readOnly rows={6} value={preview.convertedText} />
          <details className="text-xs">
            <summary className="cursor-pointer text-muted-foreground">Individual times</summary>
            <ul className="divide-y divide-border">
              {preview.conversions.map(({ originalText, convertedTime }, i) => (
                <li key={i} className="flex items-center justify-between gap-2 py-2">
                  <div className="[overflow-wrap:anywhere]"><p className="text-muted-foreground">{originalText}</p>{convertedTime}</div>
                  <CopyButton text={convertedTime} label="Copy" />
                </li>
              ))}
            </ul>
          </details>
        </section>
      ))}
    </div>
  );
}

function Converter({ initialText, userSettings, selectedModel }: TimeConverterProps) {
  const listId = useId();
  const [mode, setMode] = useState<'manual' | 'notes'>(initialText.trim() ? 'notes' : 'manual');
  const [from, setFrom] = useState(() => savedSource().name);
  const [to, setTo] = useState(() => escalationTimezoneOf(userSettings));
  const source = getTimeZone(from);
  const target = getTimeZone(to);
  const [wall, setWall] = useState(() => zonedTime(Date.now(), source ?? local));
  const manual = mode === 'manual';

  function saveSource() {
    if (!source) return;
    try { localStorage.setItem(SOURCE_KEY, source.name); } catch { /* Storage is optional. */ }
  }

  return (
    <>
      <div className="pr-6">
        <PageHeader title="Time converter" description="Manual conversion works offline." />
        <Segmented<typeof mode> aria-label="Conversion mode" value={mode} onChange={setMode} className="w-fit" options={[
          { value: 'manual', label: <><Clock3 className="size-3.5" />Manual</> },
          { value: 'notes', label: <><Sparkles className="size-3.5" />Notes</> },
        ]} />
      </div>
      <div className="grid gap-3 text-xs font-medium sm:grid-cols-2 [&>label]:min-w-0 [&>label]:[overflow-wrap:anywhere]">
        {manual && (
          <label className="grid gap-1">From{source && source.name !== from && ` (${source.name})`}
            <Input list={listId} value={from} spellCheck={false} onFocus={e => e.target.select()} onBlur={saveSource}
              aria-invalid={!source} onChange={e => setFrom(e.target.value)} />
          </label>
        )}
        <label className="grid gap-1">Convert to{target && target.name !== to && ` (${target.name})`}
          <Input list={listId} value={to} spellCheck={false} onFocus={e => e.target.select()}
            aria-invalid={!target} onChange={e => setTo(e.target.value)} />
        </label>
        <datalist id={listId}>{zones.map(zone => <option key={zone} value={zone} />)}</datalist>
        <p className="font-normal text-muted-foreground sm:col-span-2">Use a region like Europe/Paris or an offset like UTC+05:30.</p>
        {(!target || (manual && !source)) && <p role="alert" className="text-danger sm:col-span-2">Choose a valid, unambiguous time zone.</p>}
      </div>
      {manual && (
        <>
          <div className="flex flex-wrap items-end gap-2 text-xs font-medium">
            <label className="grid flex-auto gap-1">Date
              <Input type="date" className="dark:scheme-dark" value={wall.date} onChange={e => setWall({ ...wall, date: e.target.value })} />
            </label>
            <label className="grid flex-auto gap-1">Time
              <Input type="time" step={1} className="dark:scheme-dark" value={wall.time} onChange={e => setWall({ ...wall, time: e.target.value })} />
            </label>
            <Button variant="outline" disabled={!source} onClick={() => source && setWall(zonedTime(Date.now(), source))}>Now</Button>
          </div>
          {source && target && <ManualResults {...wall} source={source} target={target} />}
        </>
      )}
      <div hidden={manual}>
        <Notes initialText={initialText} selectedModel={selectedModel} target={target} />
      </div>
    </>
  );
}

export function TimeConverterModal(props: TimeConverterProps) {
  return (
    <Dialog open={props.isOpen} onOpenChange={open => !open && props.onClose()}>
      <DialogContent aria-label="Time converter" data-layout-mode={props.userSettings.layoutMode ?? 'compact'}
        className="max-h-[92dvh] grid-cols-1 overflow-y-auto bg-card data-[layout-mode=compact]:gap-3 data-[layout-mode=compact]:p-4 sm:max-w-2xl">
        <DialogTitle className="sr-only">Time converter</DialogTitle>
        {props.isOpen && <Converter {...props} />}
      </DialogContent>
    </Dialog>
  );
}
