// P102: afdæmpet kobberchip "3 nye" ved et rum eller emne. Intet ved 0.
export default function NytChip({ n, tekst }: { n: number | undefined; tekst: (n: number) => string }) {
  if (!n) return null;
  return <span className="chip shrink-0 bg-kobber-100 text-kobber-800">{tekst(n)}</span>;
}
