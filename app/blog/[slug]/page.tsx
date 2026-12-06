import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { blogPosts, getBlogPost } from "@/lib/blog";
import { AdPlaceholder } from "@/components/AdPlaceholder";
import { buildPageMetadata, getCanonicalUrl } from "@/lib/metadata";

type BlogPostPageProps = {
  params: { slug: string };
};

const guideShareImage = {
  url: getCanonicalUrl("/guide-share-card.jpg"),
  width: 1200,
  height: 630,
  alt: "Skills Compare practical guides: compare online courses by skills, costs, and credentials."
};

export const generateStaticParams = () => blogPosts.map((post) => ({ slug: post.slug }));

export const generateMetadata = ({ params }: BlogPostPageProps): Metadata => {
  const post = getBlogPost(params.slug);
  if (!post) {
    notFound();
  }
  const title = `${post.title} | Compare courses`;
  const description = post.description;
  const metadata = buildPageMetadata({
    title,
    description,
    path: `/blog/${post.slug}`,
    type: "article"
  });
  return {
    ...metadata,
    openGraph: { ...metadata.openGraph, images: [guideShareImage] },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: guideShareImage.url, alt: guideShareImage.alt }]
    }
  };
};

export default function BlogPostPage({ params }: BlogPostPageProps) {
  const post = getBlogPost(params.slug);

  if (!post) {
    notFound();
  }

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Practical guide</p>
        <h1 className="break-words text-2xl font-semibold text-slate-900 sm:text-3xl">{post.title}</h1>
        <p className="text-slate-600">{post.description}</p>
      </header>
      <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-700">{post.intro}</p>
      {post.sections.map((section, index) => (
        <section key={section.heading} className="space-y-3">
          <h2 className="text-xl font-semibold text-slate-800">{section.heading}</h2>
          <ul className="grid gap-2 text-slate-600">
            {section.points.map((point) => (
              <li key={point} className="rounded-lg bg-slate-50 px-3 py-2">{point}</li>
            ))}
          </ul>
          {index === 0 ? <AdPlaceholder /> : null}
        </section>
      ))}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-slate-800">Common mistakes to avoid</h2>
        <ul className="grid gap-2 text-slate-600">
          {post.commonMistakes.map((mistake) => (
            <li key={mistake} className="rounded-lg bg-amber-50 px-3 py-2 text-amber-800">{mistake}</li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-slate-800">Helpful next steps in Skills Compare</h2>
        <ul className="grid gap-2 text-slate-600 sm:grid-cols-2">
          {post.internalLinks.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="block rounded-lg bg-blue-50 px-3 py-2 font-medium text-blue-700 hover:bg-blue-100">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {post.sources?.length ? (
        <section className="space-y-3">
          <h2 className="text-xl font-semibold text-slate-800">Official sources</h2>
          <ul className="list-disc space-y-2 pl-5 text-slate-600">
            {post.sources.map(({ href, label }) => (
              <li key={href}><a href={href} className="text-blue-700 underline">{label}</a></li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-xl font-semibold text-slate-800">Final checklist</h2>
        <ul className="grid gap-2 text-slate-600">
          {post.checklist.map((item) => (
            <li key={item} className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-800">{item}</li>
          ))}
        </ul>
      </section>
    </article>
  );
}
