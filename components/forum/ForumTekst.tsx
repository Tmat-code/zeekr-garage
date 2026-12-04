import { Fragment } from 'react';
import AutolinkTekst from '@/components/forum/AutolinkTekst';
import { delBlokke, fedSegmenter, harPunkter } from '@/lib/forum-format';

// P80: indlægs-tekst i forummet. "- " i linjestart = punktliste med hængende
// indrykning, **tekst** = fed, links klikbare overalt. Tekst uden punkter
// renderes med præcis samme <p> som før P80.
const BASIS = 'mt-2 break-words text-grafit-800';

function Linje({ text }: { text: string }) {
  return (
    <>
      {fedSegmenter(text).map((seg, i) =>
        seg.fed ? (
          <strong key={i} className="font-semibold text-grafit-900">
            <AutolinkTekst text={seg.s} />
          </strong>
        ) : (
          <Fragment key={i}>
            <AutolinkTekst text={seg.s} />
          </Fragment>
        ),
      )}
    </>
  );
}

export default function ForumTekst({ text }: { text: string }) {
  if (!harPunkter(text)) {
    return (
      <p className={`${BASIS} whitespace-pre-line`}>
        <Linje text={text} />
      </p>
    );
  }
  return (
    <div className={BASIS}>
      {delBlokke(text).map((b, i) =>
        b.t === 'tekst' ? (
          <p key={i} className="whitespace-pre-line">
            <Linje text={b.s} />
          </p>
        ) : (
          <ul key={i} className="list-outside list-disc space-y-0.5 pl-5 marker:text-grafit-400">
            {b.punkter.map((punkt, j) => (
              <li key={j} className="pl-0.5">
                <Linje text={punkt} />
              </li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}
