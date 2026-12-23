// Pure conversion code shared by the dialog and the notes route. No device-local date parsing.
export interface TimeZone {
  name: string;
  offsetAt: (instant: number) => number; // milliseconds east of UTC
}

export const MAX_TIME_NOTE_LENGTH = 20_000;
export interface TimePreview {
  convertedText: string;
  conversions: { originalText: string; convertedTime: string }[];
}

// Regional names follow DST; explicitly seasonal abbreviations are fixed offsets.
// Don't let Intl silently assign a region to ambiguous abbreviations like IST or CST.
const aliases: Record<string, string> = {
  PT: 'America/Los_Angeles', MT: 'America/Denver', CT: 'America/Chicago', ET: 'America/New_York',
  PST: '-08:00', PDT: '-07:00', MST: '-07:00', MDT: '-06:00', CDT: '-05:00', EST: '-05:00', EDT: '-04:00',
  CET: '+01:00', CEST: '+02:00', SGT: '+08:00', HKT: '+08:00', JST: '+09:00', KST: '+09:00',
  AEST: '+10:00', AEDT: '+11:00', GMT: 'UTC', Z: 'UTC', UTC: 'UTC',
};

const pad = (n: number) => String(n).padStart(2, '0');

function offsetLabel(offset: number): string {
  if (!offset) return 'UTC';
  const s = Math.abs(offset) / 1000;
  return `UTC${offset < 0 ? '-' : '+'}${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}`
    + (s % 60 ? `:${pad(s % 60)}` : '');
}

function readOffset(value: string): number | null {
  if (value === 'UTC' || value === 'GMT') return 0;
  const match = /^(?:UTC|GMT)?([+-])(\d{1,2})(?::?(\d{2}))?(?::(\d{2}))?$/i.exec(value);
  if (!match) return null;
  const [, sign, hours, minutes = '0', seconds = '0'] = match;
  if (+minutes >= 60 || +seconds >= 60) return null;
  return ((+hours * 60 + +minutes) * 60 + +seconds) * (sign === '-' ? -1000 : 1000);
}

/** Accept city-based IANA zones and explicit offsets, including half and quarter hours. */
export function getTimeZone(input: string): TimeZone | null {
  const value = input.trim();
  if (!value || value.length > 80) return null;
  const name = aliases[value.toUpperCase()] ?? value;
  const offset = readOffset(name);
  if (offset !== null && Math.abs(offset) <= 14 * 3_600_000) {
    return { name: offsetLabel(offset), offsetAt: () => offset };
  }
  if (!name.includes('/')) return null;
  try {
    const formatter = new Intl.DateTimeFormat('en', { timeZone: name, timeZoneName: 'longOffset' });
    return {
      name,
      offsetAt(instant) {
        const part = formatter.formatToParts(instant).find(p => p.type === 'timeZoneName');
        const ms = readOffset(part?.value ?? '');
        if (ms === null) throw new RangeError('Time zone offset unavailable.');
        return ms;
      },
    };
  } catch {
    return null;
  }
}

/** Return every matching instant: no match in a DST gap, two during a clock rollback. */
export function resolveWallTime(date: string, time: string, zone: TimeZone): number[] {
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || date.startsWith('0000') || !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time)) {
    throw new RangeError('Enter a valid date and time.');
  }
  const wall = Date.parse(`${date}T${time}Z`);
  if (!Number.isFinite(wall) || new Date(wall).toISOString().slice(0, 10) !== date) {
    throw new RangeError('Enter a valid date and time.');
  }
  // Probe both sides of a potential transition, then verify each inverse. Never assume a one-hour shift.
  const day = 86_400_000;
  const offsets = new Set([zone.offsetAt(wall - day), zone.offsetAt(wall), zone.offsetAt(wall + day)]);
  return [...offsets].map(offset => wall - offset)
    .filter(instant => instant + zone.offsetAt(instant) === wall)
    .sort((a, b) => a - b);
}

export function zonedTime(instant: number, zone: TimeZone) {
  const offset = zone.offsetAt(instant);
  const [date, clock] = new Date(instant + offset).toISOString().split('T');
  const time = clock.slice(0, clock.slice(6, 8) === '00' ? 5 : 8);
  const label = offsetLabel(offset);
  const text = `${date} ${time} ${zone.name}${zone.name === label ? '' : ` (${label})`}`;
  return { date, time, text };
}

/** The model only locates timestamps. Build the preview from exact source spans, never generated prose. */
export function buildTimePreview(text: string, target: TimeZone, matches: unknown): TimePreview {
  if (!Array.isArray(matches) || matches.length > 100) throw new Error('Invalid time matches.');
  const conversions: TimePreview['conversions'] = [];
  let cursor = 0;
  let convertedText = '';
  for (const match of matches) {
    const { originalText, date, time, sourceTimezone } = match ?? {};
    if (typeof originalText !== 'string' || typeof date !== 'string' || typeof time !== 'string'
      || typeof sourceTimezone !== 'string' || !originalText.trim() || !originalText.includes(date.slice(0, 4))) continue;
    const start = text.indexOf(originalText, cursor);
    if (start < 0 || !originalText.includes(sourceTimezone)) continue;
    const source = getTimeZone(sourceTimezone);
    if (!source) continue;
    try {
      const instants = resolveWallTime(date, time, source);
      if (instants.length !== 1) continue;
      const convertedTime = zonedTime(instants[0], target).text;
      const end = start + originalText.length;
      convertedText += text.slice(cursor, end) + ` [${convertedTime}]`;
      conversions.push({ originalText, convertedTime });
      cursor = end;
    } catch {
      // An invalid calendar value must not discard the rest of the notes.
    }
  }
  return { convertedText: convertedText + text.slice(cursor), conversions };
}
