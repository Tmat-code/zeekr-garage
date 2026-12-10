import { supabaseServer } from '@/lib/supabase/server';

// P59: hvor meget plads forum-videoerne bruger hos Cloudflare R2 (admin-kun,
// dansk som de andre oprydningsværktøjer). Loftet på 8 GB ligger i databasen
// (video_opret): når det er nået, tager siden ikke imod flere videoer.
// Under 1000 MB vises MB (ellers står der "0,00 GB" for få klip), derover GB.
const MB = 1024 * 1024;
const GB = 1024 * MB;
function stoerrelse(bytes: number): string {
  const tal = (v: number, dec: number) =>
    v.toLocaleString('da-DK', { minimumFractionDigits: 0, maximumFractionDigits: dec });
  if (bytes < 1000 * MB) {
    const mb = bytes / MB;
    return `${tal(mb, mb < 10 ? 1 : 0)} MB`;
  }
  return `${tal(bytes / GB, 2)} GB`;
}

export default async function VideoForbrugPanel() {
  const { data, error } = await supabaseServer().rpc('video_forbrug');
  const r = (Array.isArray(data) ? data[0] : data) as
    | { antal: number; bytes: number; loft: number; i_koe: number; fejlede: number }
    | null;
  if (error || !r) return null; // før migrationen: vis intet

  const bytes = Number(r.bytes ?? 0);
  const loft = Number(r.loft ?? 0) || 1;
  const pct = Math.min(100, Math.round((bytes / loft) * 100));
  const fuld = bytes >= loft;

  return (
    <section className="rounded-2xl border border-grafit-200 bg-flade p-5 sm:p-6">
      <div className="mb-1 flex items-center gap-2">
        <span aria-hidden>🎬</span>
        <h2 className="text-lg font-semibold text-grafit-900">Videoer i forummet (Cloudflare R2)</h2>
      </div>
      <p className="mb-3 text-sm text-grafit-500">
        {r.antal} {r.antal === 1 ? 'video' : 'videoer'} fylder {stoerrelse(bytes)} af loftet på {stoerrelse(loft)}{' '}
        (gratis op til 10 GB). Når loftet er nået, tager siden ikke imod flere videoer.
      </p>
      <div className="h-2 w-full overflow-hidden rounded-full bg-grafit-100">
        <div className={`h-full ${fuld ? 'bg-kobber-700' : 'bg-kobber-500'}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-sm text-grafit-500">
        I kø lige nu: {r.i_koe} · Fejlede: {r.fejlede}
        {fuld && <strong className="ml-2 text-kobber-700">Loftet er nået.</strong>}
      </p>
    </section>
  );
}
