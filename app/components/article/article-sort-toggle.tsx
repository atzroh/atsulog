import Link from "next/link";
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from "lucide-react";
import type { ArticleSearchParams } from "@/app/lib/article/article-types";
import {
  buildArticleSearchUrl,
  getSortConfig,
} from "@/app/lib/article/article-utils";

type ArticleSortToggleProps = {
  searchParams: ArticleSearchParams;
  basePath: string;
};

/** The current order, "Newest" or "Oldest"; a click switches to the other. */
export function ArticleSortToggle({
  searchParams,
  basePath,
}: ArticleSortToggleProps) {
  const oldest = getSortConfig(searchParams).order === "asc";
  const Icon = oldest ? ArrowUpNarrowWide : ArrowDownWideNarrow;

  return (
    <Link
      href={buildArticleSearchUrl(basePath, searchParams, {
        order: oldest ? "desc" : "asc",
        page: null,
      })}
      title={oldest ? "Sort newest first" : "Sort oldest first"}
      className="flex items-center gap-1.5 text-sm text-muted hover:text-foreground transition-colors"
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {oldest ? "Oldest" : "Newest"}
    </Link>
  );
}
