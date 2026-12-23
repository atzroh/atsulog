import Link from "next/link";
import type { ReactNode } from "react";
import type { ArticleMetadata } from "@/app/lib/article/article-types";
import { ArticleTaxonomies } from "@/app/components/article/article-taxonomies";
import { formatDay } from "@/app/lib/date-format";

type ArticleListProps = {
  articles: ArticleMetadata[];
  basePath: string;
  /** Shown in place of the list when there are no articles. */
  empty?: ReactNode;
};

/** The articles as rows set apart by space, or `empty` when there are none. */
export function ArticleList({
  articles,
  basePath,
  empty = <p className="py-10 text-gray-700">No articles found</p>,
}: ArticleListProps) {
  if (articles.length === 0) return empty;

  return (
    <ol>
      {articles.map((article) => (
        <ArticleListItem
          key={article.slug}
          article={article}
          basePath={basePath}
        />
      ))}
    </ol>
  );
}

function ArticleListItem({
  article,
  basePath,
}: {
  article: ArticleMetadata;
  basePath: string;
}) {
  return (
    <li className="flex flex-col gap-2 py-5 first:pt-0 last:pb-0">
      <Link
        href={`${basePath}/${article.slug}`}
        className="group flex flex-col gap-1"
      >
        <h2 className="text-base font-medium leading-snug group-hover:text-sky-600 transition-colors">
          {article.title}
        </h2>
        {article.createdAt && (
          <time
            dateTime={article.createdAt}
            className="text-sm text-muted tabular-nums"
          >
            {formatDay(article.createdAt)}
          </time>
        )}
      </Link>

      {/* Kept outside the main link so each taxonomy link works on its own */}
      <ArticleTaxonomies article={article} basePath={basePath} />
    </li>
  );
}
