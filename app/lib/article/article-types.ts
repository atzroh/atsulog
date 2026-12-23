export type ArticleMetadata = {
  slug: string;
  title: string;
  /** Empty for the about page. */
  createdAt: string;
  tags: string[];
  series: string | null;
  seriesOrder: number | null;
  category: string;
  published: boolean;
};

export type ArticleDetail = {
  metadata: ArticleMetadata;
  content: string;
};

/** Which articles a query covers. "listed" is "published" without the about page. */
export type ArticleScope = "listed" | "published" | "drafts";

/** "relevance" is for keyword searches only. */
export type SortOrder = "asc" | "desc" | "relevance";

/** Search params shared by the article list pages. */
export type ArticleSearchParams = {
  page?: string | string[];
  keyword?: string | string[];
  tag?: string | string[];
  series?: string | string[];
  category?: string | string[];
  order?: string | string[];
};

/**
 * Autocomplete candidates, as produced by getTaxonomies(). All optional, since
 * a caller may offer suggestions for only some fields.
 */
export type TaxonomyCandidates = {
  tags?: string[];
  categories?: string[];
  series?: string[];
};

/** Sorted unique tags, categories and series. */
export type Taxonomies = Required<TaxonomyCandidates>;

/** An article in a list; a keyword found in the body brings the text around it. */
export type ArticleListing = ArticleMetadata & { excerpt?: string };

/** The search params that narrow a list to a series, category or tag. */
export type FilterKey = "series" | "category" | "tag";

/** Values a search can still be narrowed by, with the articles each would leave. */
export type ArticleFilters = Record<
  FilterKey,
  { value: string; count: number }[]
>;

/** One page of search results. */
export type ArticlePage = {
  items: ArticleListing[];
  currentPage: number;
  totalPages: number;
  /** Matches across every page. */
  totalCount: number;
};

/** The published neighbours of an article within its series. */
export type SeriesNeighbors = {
  series: string;
  previous: ArticleMetadata | null;
  next: ArticleMetadata | null;
};

/** A category with the number of articles in it. */
export type CategoryCount = {
  category: string;
  count: number;
};

/** A tag with the number of articles carrying it. */
export type TagCount = {
  tag: string;
  count: number;
};
