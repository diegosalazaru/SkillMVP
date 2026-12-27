import React from "react";
import type { SaylorListing } from "@/lib/saylor-listing";

export function SaylorCourseDisclosure({ listing }: { listing: SaylorListing }) {
  return (
    <>
      <section aria-label="Course access and certificate" className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-600">
        <h2 className="font-semibold text-slate-900">Free course and non-credit certificate</h2>
        <p className="mt-2">{listing.access}{" "}
          <a className="underline" href={listing.syllabusUrl}>Official syllabus and exam terms</a>.
        </p>
      </section>
      <aside aria-label="Source attribution" className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-600">
        <h2 className="font-semibold text-slate-900">Source attribution</h2>
        <p className="mt-2">Selected course listing facts from{" "}
          <a className="underline" href={listing.sourceUrl}>{listing.creator}</a>, licensed under{" "}
          <a className="underline" href={listing.licenseUrl}>{listing.license}</a>.{" "}
          {listing.changes} This credit does not imply endorsement.{" "}
          <a className="underline" href={listing.noticesUrl}>Original terms of use</a>.
        </p>
      </aside>
    </>
  );
}
