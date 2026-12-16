import { notFound, permanentRedirect } from "next/navigation"
import { BLOG_REDIRECTS } from "@/lib/blog-redirects"
import { FeaturedDeals } from "@/components/featured-deals"
import type { Metadata } from "next"
import { Link } from "@/i18n/navigation"
import { format } from "date-fns"
import { es as dateEs } from "date-fns/locale"
import { CalendarDays, Tag, ArrowLeft, User } from "lucide-react"
import { TOPIC_TAG_PREFIX, topicBySlug } from "@/lib/news-topics"
import { getBlogPostBySlug, getRecentBlogPosts, getBusinessesForBlogCategory } from "@/lib/queries"
import { SafeImage } from "@/components/safe-image"
import { newsCoverUrl } from "@/lib/news-cover"
import { BlogRelatedLinks } from "@/components/blog-related-links"
import { BlogBusinessSpotlight } from "@/components/blog-business-spotlight"
import { SubscribeForm } from "@/components/subscribe-form"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { pageAlternates, seoTitle } from "@/lib/seo"

// A post rendered once was otherwise frozen until the next deploy: DB edits (SEO passes,
// corrections, new FAQ blocks) must show within minutes, not after a build.
export const revalidate = 300

const siteUrl = process.env.AUTH_URL ?? "http://localhost:3000"

export async function generateMetadata({
  params,
}: {
  params: { slug: string; locale: string }
}): Promise<Metadata> {
  setRequestLocale(params.locale)
  const [post, tUi] = await Promise.all([
    getBlogPostBySlug(params.slug, params.locale),
    getTranslations({ locale: params.locale, namespace: "newsUi.blog" }),
  ])
  if (!post) return { title: tUi("postNotFound") }

  const es = params.locale === "es"
  const description =
    post.metaDescription ?? post.excerpt ?? tUi("readOnBlog", { title: post.title })

  return {
    // Headlines run long (news desk writes for the page, not the <title>): trim at a
    // word boundary so title + " | Lompoc Locals" stays ≤ 60. og:title keeps the full headline.
    title: seoTitle(post.title),
    description,
    openGraph: {
      title: post.title,
      description,
      url: `${siteUrl}${es ? "/es" : ""}/blog/${post.slug}`,
      locale: es ? "es_US" : "en_US",
      type: "article",
      publishedTime: post.publishedAt?.toISOString(),
      authors: post.authorName ? [post.authorName] : undefined,
      // 28 of 48 posts have no image of their own. A shared link with a blank card is the one
      // nobody clicks, so fall back to a real Lompoc photograph instead of leaving it empty.
      images: [
        post.imageUrl
          ? { url: post.imageUrl, alt: post.title }
          : post.category === "local-news"
            ? { url: newsCoverUrl({ ...post, title: post.titleEn }, siteUrl), alt: post.title }
            : { url: `${siteUrl}/lompoc-hero.jpg`, alt: "Lompoc, California" },
      ],
    },
    alternates: pageAlternates(`/blog/${params.slug}`, params.locale),
  }
}

export default async function BlogPostPage({ params }: { params: { slug: string; locale: string } }) {
  setRequestLocale(params.locale)
  // next.config.mjs does the 308 at the routing layer; this is the fallback.
  const movedTo = BLOG_REDIRECTS[params.slug]
  if (movedTo) permanentRedirect(`${params.locale === "es" ? "/es" : ""}${movedTo}`)
  const [t, tUi, tCat] = await Promise.all([
    getTranslations({ locale: params.locale, namespace: "blog" }),
    getTranslations({ locale: params.locale, namespace: "newsUi.blog" }),
    getTranslations({ locale: params.locale, namespace: "newsUi.blogCategories" }),
  ])
  const es = params.locale === "es"

  const [post, recentPosts] = await Promise.all([
    getBlogPostBySlug(params.slug, params.locale),
    getRecentBlogPosts(3, params.locale),
  ])

  if (!post) notFound()

  const relatedBusinesses = await getBusinessesForBlogCategory(post.category ?? null, 3)

  const relatedPosts = recentPosts.filter((p) => p.slug !== post.slug).slice(0, 2)

  const categoryName = post.category
    ? tCat.has(post.category) ? tCat(post.category) : post.category.replace(/-/g, " ")
    : null
  // The house byline is the only author string we own; real names stay as written.
  const authorName =
    post.authorName === "Lompoc Locals Team" ? tUi("teamAuthor") : post.authorName
  // `topic:<slug>` tags are internal routing for the news desk — show the topic's
  // localized name instead of the raw tag, and drop any topic we don't recognize.
  const visibleTags = (post.tags ?? []).flatMap((tag) => {
    if (!tag.startsWith(TOPIC_TAG_PREFIX)) return [tag]
    const topic = topicBySlug(tag.slice(TOPIC_TAG_PREFIX.length))
    return topic ? [`${topic.emoji} ${es ? topic.es : topic.en}`] : []
  })

  // Schema.org BlogPosting structured data
  // Local news gets NewsArticle (Top Stories / Google News eligibility); everything
  // else stays BlogPosting. Images are required for Discover, so fall back to the
  // town hero rather than omitting the field.
  const isNews = post.category === "local-news"
  const structuredData = {
    "@context": "https://schema.org",
    "@type": isNews ? "NewsArticle" : "BlogPosting",
    headline: post.title,
    description: post.metaDescription ?? post.excerpt ?? undefined,
    image: [post.imageUrl ?? (isNews ? newsCoverUrl({ ...post, title: post.titleEn }, siteUrl) : `${siteUrl}/lompoc-hero.jpg`)],
    url: `${siteUrl}/blog/${post.slug}`,
    mainEntityOfPage: { "@type": "WebPage", "@id": `${siteUrl}/blog/${post.slug}` },
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: {
      "@type": "Person",
      name: post.authorName ?? "Lompoc Locals",
    },
    publisher: {
      "@type": "Organization",
      name: "Lompoc Locals",
      url: siteUrl,
      logo: { "@type": "ImageObject", url: `${siteUrl}/icon.svg` },
    },
    keywords: post.tags?.join(", "),
    articleSection: post.category ?? undefined,
    // Only "es-US" when the Spanish body actually rendered — a /es page whose twin isn't
    // translated yet is still an English article.
    inLanguage: post.contentLang === "es" ? "es-US" : "en-US",
    isPartOf: isNews
      ? { "@type": "WebPage", name: "Lompoc News", url: `${siteUrl}/news` }
      : { "@type": "Blog", name: "Lompoc Locals Blog", url: `${siteUrl}/blog` },
  }

  return (
    <>
      {/* Schema.org structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <main className="max-w-3xl mx-auto px-4 py-10">
        {/* Back nav */}
        <Link
          href="/blog"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> {t("backToBlog")}
        </Link>

        <article>
          {/* Category */}
          {post.category && (
            <Link
              href={`/blog?category=${encodeURIComponent(post.category)}`}
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-primary mb-3 hover:text-primary/80"
            >
              <Tag className="w-3 h-3" />
              {categoryName}
            </Link>
          )}

          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4 leading-tight">
            {post.title}
          </h1>

          {/* Meta */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-6">
            {post.publishedAt && (
              <span className="flex items-center gap-1">
                <CalendarDays className="w-4 h-4" />
                {format(
                  post.publishedAt,
                  es ? "d 'de' MMMM 'de' yyyy" : "MMMM d, yyyy",
                  { locale: es ? dateEs : undefined }
                )}
              </span>
            )}
            {authorName && (
              <span className="flex items-center gap-1">
                <User className="w-4 h-4" />
                {authorName}
              </span>
            )}
          </div>

          {/* Featured image */}
          {(
            <div className="mb-8 rounded-2xl overflow-hidden aspect-[16/9] bg-gray-100">
              <SafeImage
                src={newsCoverUrl({ ...post, title: post.titleEn })}
                alt={post.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Excerpt/intro */}
          {post.excerpt && (
            <p className="text-lg text-gray-600 mb-6 font-medium leading-relaxed border-l-4 border-primary pl-4">
              {post.excerpt}
            </p>
          )}

          {/* Content */}
          <div
            className="prose prose-gray prose-headings:font-bold prose-a:text-primary prose-a:no-underline hover:prose-a:underline max-w-none [&_.sources]:mt-10 [&_.sources]:border-t [&_.sources]:border-gray-100 [&_.sources]:pt-4 [&_.sources]:text-xs [&_.sources]:text-gray-500"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />

          {/* Tags */}
          {visibleTags.length > 0 && (
            <div className="mt-8 pt-6 border-t border-gray-100">
              <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">{t("tags")}</p>
              <div className="flex flex-wrap gap-2">
                {visibleTags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-md"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </article>

        {/* Internal linking — related posts + deals CTA */}
        {relatedPosts.length > 0 && (
          <BlogRelatedLinks posts={relatedPosts} title={t("relatedArticles")} locale={params.locale} />
        )}

        {/* Platform business recommendations */}
        <BlogBusinessSpotlight
          businesses={relatedBusinesses}
          title={t("localBusinesses")}
          supportLocalText={t("supportLocal")}
          browseAllText={t("browseAllBusinesses")}
          activeDealsLabel={(count) =>
            t(count === 1 ? "activeDealSingular" : "activeDealPlural", { count })
          }
        />

        {/* Lead capture: the weekly digest (locals) + a line for owners (businesses) */}
        <div className="mt-10 rounded-2xl bg-primary p-6 text-primary-foreground sm:p-8">
          <p className="text-lg font-bold">{t("subscribeTitle")}</p>
          <p className="mb-4 mt-1 text-sm text-primary-foreground/85">{t("subscribeBody")}</p>
          <SubscribeForm variant="inverted" />
          <p className="mt-4 text-xs text-primary-foreground/80">
            {t("businessCta")}{" "}
            <Link href="/signup/business" className="font-semibold underline underline-offset-2">
              {t("businessCtaLink")}
            </Link>
          </p>
        </div>

        {/* CTA to deals */}
        <div className="mt-10 p-6 bg-accent rounded-2xl border border-primary/20 text-center">
          <p className="text-accent-foreground font-semibold mb-2">
            {t("lookingForDeals")}
          </p>
          <p className="text-accent-foreground/80 text-sm mb-4">
            {t("lookingForDealsBody")}
          </p>
          <Link
            href="/"
            className="inline-block px-5 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
          >
            {t("browseDeals")}
          </Link>
        </div>

        {/* CTA to events — every story routes readers to the live Lompoc events calendar */}
        <div className="mt-4 p-6 bg-gray-50 rounded-2xl border border-gray-200 text-center">
          <p className="text-gray-900 font-semibold mb-1">{t("whatsHappening")}</p>
          <p className="text-gray-600 text-sm mb-4">{t("whatsHappeningBody")}</p>
          <Link
            href="/events"
            className="inline-block px-5 py-2 border border-primary text-primary rounded-lg text-sm font-medium hover:bg-primary/5 transition-colors"
          >
            {t("browseEvents")} →
          </Link>
        </div>
      </main>
      <FeaturedDeals />
    </>
  )
}
