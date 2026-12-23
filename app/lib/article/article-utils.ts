import type {
  ArticleMetadata,
  ArticleSearchParams,
  FilterKey,
  SortOrder,
} from "@/app/lib/article/article-types";
import { formatDateTimeCompact } from "@/app/lib/date-format";

type ArticleForm = ReturnType<typeof parseArticleForm>;

/** The first value of a search parameter. */
export function getParam(
  param: string | string[] | undefined,
  defaultValue: string = "",
): string {
  if (Array.isArray(param)) return param[0] ?? defaultValue;
  return param ?? defaultValue;
}

/** Comma-separated tags, trimmed, without empties. */
export function splitTags(value: string): string[] {
  return value
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

/** Reads the fields shared by the create and edit forms. */
export function parseArticleForm(formData: FormData) {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  return {
    title: raw.title,
    category: raw.category,
    series: raw.series.trim() || null,
    tags: splitTags(raw.tags),
    content: raw.content,
    isPublished: raw.intent === "publish",
  };
}

/** A new article from the form, created at `now`. */
export function buildNewArticle(
  form: Omit<ArticleForm, "content">,
  now: Date,
): ArticleMetadata {
  const timestamp = formatDateTimeCompact(now);

  return {
    slug: form.isPublished ? timestamp : `draft-${timestamp}`,
    title: form.title,
    category: form.category,
    series: form.series,
    seriesOrder: null,
    tags: form.tags,
    createdAt: now.toISOString(),
    published: form.isPublished,
  };
}

/** `existing` with the form applied; a published article never reverts to a draft. */
export function applyArticleEdit(
  existing: ArticleMetadata,
  form: Omit<ArticleForm, "content">,
): ArticleMetadata {
  return {
    ...existing,
    title: form.title,
    category: form.category,
    series: form.series,
    tags: form.tags,
    published: existing.published || form.isPublished,
  };
}

/** Whitespace-separated search terms, with full-width letters and digits and half-width kana unified. */
export function getSearchTerms(params: ArticleSearchParams): string[] {
  return getParam(params.keyword)
    .replace(/[０-９Ａ-Ｚａ-ｚｦ-ﾟ]+/g, (s) => s.normalize("NFKC"))
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * createdAt, newest first by default; a series goes by seriesOrder, oldest
 * first. A keyword search goes by relevance until an order is chosen.
 */
export function getSortConfig(params: ArticleSearchParams): {
  field: keyof ArticleMetadata;
  order: SortOrder;
} {
  const orderParam = getParam(params.order);
  const hasSeries = !!getParam(params.series);

  const defaultOrder = getSearchTerms(params).length
    ? "relevance"
    : hasSeries
      ? "asc"
      : "desc";

  return {
    field: hasSeries ? "seriesOrder" : "createdAt",
    order:
      orderParam === "asc" || orderParam === "desc" ? orderParam : defaultOrder,
  };
}

/** The page `pageParam` asks for, clamped to the pages there are (at least one). */
export function resolvePage(
  pageParam: string | string[] | undefined,
  total: number,
  perPage: number,
): { currentPage: number; totalPages: number } {
  const rawPage = Number.parseInt(getParam(pageParam, "1"), 10);
  const requestedPage = rawPage > 0 ? rawPage : 1;

  const totalPages = Math.max(1, Math.ceil(total / perPage));
  return { currentPage: Math.min(requestedPage, totalPages), totalPages };
}

/**
 * Editor defaults for an article joining `series`, taken from its latest
 * article. Only fields still empty (or auto-filled) are returned.
 */
export function suggestSeriesDefaults(
  series: string,
  articles: ArticleMetadata[],
  current: { title: string; category: string; tags: string },
): { title?: string; category?: string; tags?: string } {
  const previous = articles
    .filter((article) => article.series === series)
    .sort((a, b) => (b.seriesOrder ?? 0) - (a.seriesOrder ?? 0))[0];
  const suggestion: { title?: string; category?: string; tags?: string } = {};

  if (current.title.trim() === "" || /#\d{3}$/.test(current.title)) {
    const order = previous ? (previous.seriesOrder ?? 0) + 1 : 0;
    suggestion.title = `${series}#${String(order).padStart(3, "0")}`;
  }

  if (previous) {
    if (current.category === "" || current.category === "General") {
      suggestion.category = previous.category;
    }
    if (current.tags.trim() === "") {
      suggestion.tags = previous.tags.join(", ");
    }
  }
  return suggestion;
}

/**
 * A list page filtered to one tag, category or series, on top of `searchParams`
 * when given. Tags add up; the others hold one value.
 */
export function taxonomyHref(
  basePath: string,
  key: FilterKey,
  value: string,
  searchParams: ArticleSearchParams = {},
): string {
  const tags = splitTags(getParam(searchParams.tag));
  return buildArticleSearchUrl(basePath, searchParams, {
    [key]:
      key === "tag" ? [...new Set([...tags, value])].join(",") : value,
    page: null,
  });
}

/** Existing params with `updates` applied; null or undefined removes a key. */
export function buildArticleSearchUrl(
  basePath: string,
  searchParams: ArticleSearchParams,
  updates: Record<string, string | number | null | undefined>,
): string {
  const params = new URLSearchParams();

  Object.entries(searchParams).forEach(([key, value]) => {
    if (!value) return;
    if (Array.isArray(value)) {
      value.forEach((v) => params.append(key, v));
    } else {
      params.append(key, value);
    }
  });

  Object.entries(updates).forEach(([key, value]) => {
    if (value === null || value === undefined) {
      params.delete(key);
    } else {
      params.set(key, String(value));
    }
  });

  const queryString = params.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
}
