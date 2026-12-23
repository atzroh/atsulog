import Link from "next/link";
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Sparkles } from "lucide-react";
import type {
  ArticleSearchParams,
  SortOrder,
} from "@/app/lib/article/article-types";
import {
  buildArticleSearchUrl,
  getSearchTerms,
  getSortConfig,
} from "@/app/lib/article/article-utils";

type ArticleSortToggleProps = {
  searchParams: ArticleSearchParams;
  basePath: string;
};

const ORDERS = {
  relevance: { label: "Relevance", Icon: Sparkles },
  desc: { label: "Newest", Icon: ArrowDownWideNarrow },
  asc: { label: "Oldest", Icon: ArrowUpNarrowWide },
};

/** The current order; a click moves to the next. Relevance is offered only with a keyword. */
export function ArticleSortToggle({
  searchParams,
  basePath,
}: ArticleSortToggleProps) {
  const { order } = getSortConfig(searchParams);
  const orders: SortOrder[] = getSearchTerms(searchParams).length
    ? ["relevance", "desc", "asc"]
    : ["desc", "asc"];
  const next = orders[(orders.indexOf(order) + 1) % orders.length];
  const { label, Icon } = ORDERS[order];

  // The default order stays out of the URL, so a new search can pick its own.
  const isDefault =
    getSortConfig({ ...searchParams, order: undefined }).order === next;

  return (
    <Link
      href={buildArticleSearchUrl(basePath, searchParams, {
        order: isDefault ? null : next,
        page: null,
      })}
      title={`Switch to ${ORDERS[next].label}`}
      className="flex items-center gap-1.5 text-sm text-muted hover:text-foreground transition-colors"
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </Link>
  );
}
