import { useState } from 'react';
import { POSTER_FORMATS, PosterFormat, PosterResult } from '@/util/weeklyPoster';
import { downloadWeeklyPoster } from '@/util/downloadWeeklyPoster';

type Props = {
  format: PosterFormat;
  onFormat: (format: PosterFormat) => void;
  result: PosterResult;
  filename: string;
};
export default function WeeklyPosterControls({ format, onFormat, result, filename }: Props) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = result.total > 0;
  const download = async (index: number) => {
    setBusy(true); setMessage('');
    try {
      await downloadWeeklyPoster(result.pages[index], `${filename}-${format}${result.pages.length > 1 ? `-${index + 1}` : ''}.png`);
      setMessage('PNG download prepared.');
    } catch { setMessage('Unable to download the PNG. Try again or use Print / Save PDF.'); }
    finally { setBusy(false); }
  };
  return <div className="space-y-3 print:hidden">
    <fieldset className="flex flex-wrap gap-2">
      <legend className="mb-2 text-xs font-bold uppercase tracking-widest text-amber-200">Poster format</legend>
      {POSTER_FORMATS.map(option => <button key={option.value} type="button" aria-pressed={format === option.value}
        onClick={() => { onFormat(option.value); setMessage(''); }}
        className={`rounded-full px-4 py-2 text-sm font-semibold border ${format === option.value ? 'bg-amber-400 border-amber-400 text-slate-950' : 'border-slate-600 text-slate-200 hover:border-amber-300'}`}>
        {option.label}
      </button>)}
    </fieldset>
    <p className="text-sm text-slate-300" aria-live="polite">
      {format === 'social' ? (ready && result.shown < result.total ? `Showing ${result.shown} of ${result.total} shows. Choose Complete guide or All shows for every event.` : 'A 1080 × 1350 poster designed for Instagram and Facebook.') : format === 'full' ? 'Every show in a readable, printable set.' : 'Every show in one long PNG when possible; use Complete guide for printing or very large weeks.'}
      {ready && ` ${result.pages.length} ${result.pages.length === 1 ? 'page' : 'pages'}.`}
    </p>
    {ready && <div className="flex flex-wrap gap-2">
      {result.pages.map((_, index) => <button key={index} type="button" disabled={busy} onClick={() => void download(index)}
        className="rounded-full bg-amber-400 px-4 py-2 text-sm font-black text-slate-950 disabled:opacity-50">{result.pages.length === 1 ? 'Download PNG' : `PNG ${index + 1}`}</button>)}
      {format !== 'tall' && <button type="button" onClick={() => window.print()} className="rounded-full border border-amber-300/60 px-4 py-2 text-sm font-semibold text-amber-100">Print / Save PDF</button>}
    </div>}
    {message && <p role="status" className="text-sm text-amber-100">{message}</p>}
  </div>;
}
