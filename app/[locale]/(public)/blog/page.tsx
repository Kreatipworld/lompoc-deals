import type { Metadata } from "next"
import { Link } from "@/i18n/navigation"
import { format } from "date-fns"
import { es as dateEs } from "date-fns/locale"
import { CalendarDays, Tag, ChevronLeft, ChevronRight, User, ArrowRight } from "lucide-react"
import { getPublishedBlogPosts, getBlogCategories, countPublishedBlogPosts } from "@/lib/queries"
import { SafeImage } from "@/components/safe-image"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { pageAlternates } from "@/lib/seo"

export const revalidate = 3600 // the index is otherwise frozen at build time; new posts must show within the hour

const siteUrl = process.env.AUTH_URL ?? "http://localhost:3000"
const PAGE_SIZE = 12

export async function generateMetadata({
  params,
}: {
  params: { locale: string }
}): Promise<Metadata> {
  setRequestLocale(params.locale)
  const t = await getTranslations({ locale: params.locale, namespace: "newsUi.blog" })
  const es = params.locale === "es"
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: {
      title: t("ogTitle"),
      description: t("ogDescription"),
      url: `${siteUrl}${es ? "/es" : ""}/blog`,
      locale: es ? "es_US" : "en_US",
    },
    alternates: pageAlternates("/blog", params.locale),
  }
}

export default async function BlogIndexPage({
  params,
  searchParams,
}: {
  params: { locale: string }
  searchParams: { category?: string; page?: string }
}) {
  setRequestLocale(params.locale)
  const t = await getTranslations({ locale: params.locale, namespace: "blog" })
  const tCat = await getTranslations({ locale: params.locale, namespace: "newsUi.blogCategories" })
  const es = params.locale === "es"
  const dateOpts = { locale: es ? dateEs : undefined }
  const longDate = es ? "d 'de' MMMM 'de' yyyy" : "MMMM d, yyyy"
  const shortDate = es ? "d MMM yyyy" : "MMM d, yyyy"
  // Categories are slugs in the DB; unknown ones fall back to the de-hyphenated slug.
  const categoryName = (slug: string) => (tCat.has(slug) ? tCat(slug) : slug.replace(/-/g, " "))

  const category = searchParams.category ?? undefined
  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10))
  const offset = (page - 1) * PAGE_SIZE

  const [posts, categories, total] = await Promise.all([
    getPublishedBlogPosts(PAGE_SIZE, offset, category, undefined, params.locale),
    getBlogCategories(),
    countPublishedBlogPosts(category),
  ])

  const totalPages = Math.ceil(total / PAGE_SIZE)

  // Split hero from grid only on first page with no category filter
  const isDefaultView = !category && page === 1
  const heroPost = isDefaultView && posts.length > 0 ? posts[0] : null
  const gridPosts = isDefaultView ? posts.slice(1) : posts

  return (
    <main className="max-w-6xl mx-auto px-4 py-10">
      {/* Page header */}
      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-1">
          {t("eyebrow")}
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#241627] sm:text-4xl mb-2">
          {t("heading")}
        </h1>
        <p className="text-gray-600 text-lg max-w-2xl">
          {t("subheading")}
        </p>
      </header>

      {/* Category filter */}
      {categories.length > 0 && (
        <nav className="flex flex-wrap gap-2 mb-8" aria-label={t("blogCategoriesLabel")}>
          <Link
            href="/blog"
            className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              !category
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-white text-gray-600 border-gray-200 hover:border-primary hover:text-primary"
            }`}
          >
            {t("filterAll")}
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat}
              href={`/blog?category=${encodeURIComponent(cat)}`}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                category === cat
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-white text-gray-600 border-gray-200 hover:border-primary hover:text-primary"
              }`}
            >
              {categoryName(cat)}
            </Link>
          ))}
        </nav>
      )}

      {posts.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-xl">{t("noPosts")}</p>
        </div>
      ) : (
        <>
          {/* Hero post — first post on default view */}
          {heroPost && (
            <Link href={`/blog/${heroPost.slug}`} className="group block mb-10">
              <article className="relative rounded-3xl overflow-hidden bg-gray-900 min-h-[380px] flex flex-col justify-end">
                {heroPost.imageUrl && (
                  <div className="absolute inset-0">
                    <SafeImage
                      src={heroPost.imageUrl}
                      alt={heroPost.title}
                      className="w-full h-full object-cover opacity-50 group-hover:opacity-60 transition-opacity duration-300"
                    />
                  </div>
                )}
                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/40 to-transparent" />

                <div className="relative p-8 sm:p-10">
                  {heroPost.category && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-gold mb-3">
                      <Tag className="w-3 h-3" />
                      {categoryName(heroPost.category)}
                    </span>
                  )}
                  <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3 leading-tight group-hover:text-gold transition-colors">
                    {heroPost.title}
                  </h2>
                  {heroPost.excerpt && (
                    <p className="text-gray-300 text-sm sm:text-base line-clamp-2 mb-4 max-w-2xl">
                      {heroPost.excerpt}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-gray-400">
                    {heroPost.publishedAt && (
                      <span className="flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" />
                        {format(heroPost.publishedAt, longDate, dateOpts)}
                      </span>
                    )}
                    {heroPost.authorName && (
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {heroPost.authorName}
                      </span>
                    )}
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-gold/80 group-hover:text-gold transition-colors">
                    {t("readArticle")} <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </article>
            </Link>
          )}

          {/* Post grid */}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {gridPosts.map((post) => (
              <article
                key={post.id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md hover:border-primary/20 transition-all flex flex-col"
              >
                {post.imageUrl && (
                  <Link href={`/blog/${post.slug}`} className="group block aspect-[16/9] overflow-hidden bg-gray-100">
                    <SafeImage
                      src={post.imageUrl}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </Link>
                )}
                <div className="p-5 flex flex-col flex-1">
                  {post.category && (
                    <Link
                      href={`/blog?category=${encodeURIComponent(post.category)}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-primary mb-2 hover:text-primary/80 w-fit"
                    >
                      <Tag className="w-3 h-3" />
                      {categoryName(post.category)}
                    </Link>
                  )}
                  <h2 className="text-base font-bold text-gray-900 mb-2 leading-snug flex-1">
                    <Link href={`/blog/${post.slug}`} className="hover:text-primary transition-colors">
                      {post.title}
                    </Link>
                  </h2>
                  {post.excerpt && (
                    <p className="text-gray-500 text-sm line-clamp-2 mb-3">{post.excerpt}</p>
                  )}
                  <div className="mt-auto flex items-center justify-between text-xs text-gray-400 pt-3 border-t border-gray-50">
                    {post.publishedAt && (
                      <span className="flex items-center gap-1">
                        <CalendarDays className="w-3 h-3" />
                        {format(post.publishedAt, shortDate, dateOpts)}
                      </span>
                    )}
                    {post.authorName && (
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {post.authorName}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <nav className="mt-12 flex items-center justify-center gap-2" aria-label={t("paginationLabel")}>
              {page > 1 && (
                <Link
                  href={`/blog?${category ? `category=${encodeURIComponent(category)}&` : ""}page=${page - 1}`}
                  className="flex items-center gap-1 px-4 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" /> {t("paginationPrev")}
                </Link>
              )}
              <span className="text-sm text-gray-500">
                {t("paginationPage", { page, total: totalPages })}
              </span>
              {page < totalPages && (
                <Link
                  href={`/blog?${category ? `category=${encodeURIComponent(category)}&` : ""}page=${page + 1}`}
                  className="flex items-center gap-1 px-4 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  {t("paginationNext")} <ChevronRight className="w-4 h-4" />
                </Link>
              )}
            </nav>
          )}
        </>
      )}
    </main>
  )
}
