// Display-only instants. Provider configuration and calendar exports stay independent.
export const CENTRAL_ZONE = 'America/Chicago';
export const EVENT_END='2027-01-13T21:00:00Z';
export const EVENT_STARTS={ regular:['2027-01-13T18:00:00Z'], vip:[] } as const;
export type EventKind='regular'|'vip'; // legacy component prop, never schedule a second session
export function resolveDeviceZone(readZone = (): string | undefined => Intl.DateTimeFormat().resolvedOptions().timeZone) {
  try {
    const zone = readZone();
    if (zone) {
      new Intl.DateTimeFormat('en-US', { timeZone: zone }).format(0);
      return zone;
    }
  } catch { /* Missing or invalid device zone: retain the canonical fallback. */ }
  return CENTRAL_ZONE;
}

export function formatEventTime(event: EventKind, requestedZone?: string) {
  const timeZone = resolveDeviceZone(() => requestedZone);
  const first=new Date(EVENT_STARTS.regular[0]), end=new Date(EVENT_END);
  const fmt=(date:Date, options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat('en-US',{...options,timeZone}).format(date);
  const dates=fmt(first,{dateStyle:'long'}), fullDates=fmt(first,{dateStyle:'full'});
  const shortDates=fmt(first,{month:'short',day:'numeric'});
  const clock={hour:'numeric',minute:'2-digit'} as const;
  const time=fmt(first,{...clock,timeZoneName:'short'});
  const range=`${fmt(first,clock)}–${fmt(end,{...clock,timeZoneName:'short'})}${dates!==fmt(end,{dateStyle:'long'})?' (next day)':''}`;
  const accessible=`${fullDates}, ${range}. One three-hour session.`;
  const display={dates,shortDates,fullDates,time,range,accessible,accessibleRange:accessible,schedule:`${dates} · ${range}`,timeZone};
  return event==='regular'?display:{...display,...Object.fromEntries(Object.keys(display).filter(k=>k!=='timeZone').map(k=>[k,'Not scheduled']))};
}
