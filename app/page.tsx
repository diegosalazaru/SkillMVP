import type { Metadata } from "next";
import Link from "next/link";
import { getBlogPost, powerBiGuideSlug } from "@/lib/blog";
import HomeClient from "./HomeClient";
import { SeoLinks } from "../src/components/seo/SeoLinks";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Compare courses online | Skills Compare",
  description:
    "Compare online courses by price, duration, level and certificate before deciding.",
  path: "/"
});

export default function HomePage() {
  const powerBiGuide = getBlogPost(powerBiGuideSlug);
  return (
    <div className="space-y-12">
      <HomeClient />

      <section className="border-l-2 border-blue-200 pl-4 text-sm leading-relaxed text-slate-600">
        <p>
          Compare factual course signals, then verify final provider details before enrolling.
        </p>
      </section>

      {powerBiGuide ? (
        <section className="space-y-3 border-t border-slate-200 pt-8">
          <h2 className="text-xl font-semibold text-slate-900">Course decision guides</h2>
          <Link href={`/blog/${powerBiGuide.slug}`} className="block font-medium text-blue-700 underline">{powerBiGuide.title}</Link>
          <Link href="/blog" className="block font-medium text-blue-700 underline">See all course guides</Link>
        </section>
      ) : null}
      <section className="space-y-4 border-t border-slate-200 pt-8">
        <div className="space-y-2">
          <h2 className="text-xl font-semibold text-slate-900">Explore more skills</h2>
          <p className="text-sm text-slate-600">
            Secondary guides for exploring the available catalog.
          </p>
        </div>
        <SeoLinks />
      </section>
    </div>
  );
}
