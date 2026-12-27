import React from "react";
import type { DrChuckListing } from "@/lib/dr-chuck-listing";

export function DrChuckCourseDisclosure({listing}:{listing:DrChuckListing}) {
  return (
    <>
      <section aria-label="Course access" className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-600">
        <h2 className="font-semibold text-slate-900">Free course access</h2>
        <p className="mt-2">{listing.access}</p>
        <a className="underline" href={listing.syllabusUrl}>Official course lessons</a>
      </section>
      <aside aria-label="Source attribution" className="mt-6 border-t border-slate-200 pt-4 text-sm text-slate-600">
        <h2 className="font-semibold text-slate-900">Source attribution</h2>
        <p className="mt-2">Selected course listing facts from{" "}
          <a className="underline" href={listing.sourceUrl}>{listing.creator}</a>, licensed under{" "}
          <a className="underline" href={listing.licenseUrl}>{listing.license}</a>.{" "}
          {listing.changes} This credit does not imply endorsement.{" "}
          <a className="underline" href={listing.rightsUrl}>Original notices</a>.
        </p>
      </aside>
    </>
  );
}
