import "server-only";

import type { DatabaseSync, SQLInputValue } from "node:sqlite";

import { connection } from "next/server";

import type {
  ArticleDetail,
  ArticleFilters,
  ArticleListing,
  ArticleMetadata,
  ArticlePage,
  ArticleScope,
  ArticleSearchParams,
  CategoryCount,
  FilterKey,
  SeriesNeighbors,
  TagCount,
  Taxonomies,
} from "@/app/lib/article/article-types";
import {
  getParam,
  getSearchTerms,
  getSortConfig,
  resolvePage,
  splitTags,
} from "@/app/lib/article/article-utils";
import { formatDateTimeCompact } from "@/app/lib/date-format";
import { buildExcerpt } from "@/app/lib/article/article-excerpt";
import { getArticleDb, transaction } from "@/app/lib/db/db";
import { siteConfig } from "@/app/lib/site-config";

// --- Types ---

type ArticleRow = {
  slug: string;
  title: string;
  category: string;
  series: string | null;
  series_order: number | null;
  tags: string;
  created_at: string;
  published: number;
};

type DetailRow = ArticleRow & { content: string };

/** A WHERE clause and its positional parameters. */
type Condition = { sql: string; params: SQLInputValue[] };

// --- Constants ---

const ARTICLE_COLUMNS = `slug, title, category, series, series_order,
  created_at, published`;

/** Tags come back as a JSON array, in name order. */
const selectFrom = (extraColumns: string = "") =>
  `SELECT a.slug, a.title, a.category, a.series, a.series_order,
    a.created_at, a.published,
    (SELECT json_group_array(tag ORDER BY tag) FROM article_tags t
      WHERE t.slug = a.slug) AS tags${extraColumns}
  FROM articles a`;

const SELECT_METADATA = selectFrom();
const SELECT_DETAIL = selectFrom(", a.content");

const SORT_COLUMNS: Partial<Record<keyof ArticleMetadata, string>> = {
  createdAt: "a.created_at",
  seriesOrder: "a.series_order",
};

// --- Public API ---

/** Every article, drafts included; for the editor's suggestions. */
export async function getArticles(): Promise<ArticleMetadata[]> {
  // Request time only: a build that opened the database would create it.
  await connection();
  const rows = getArticleDb().prepare(SELECT_METADATA).all() as ArticleRow[];
  return rows.map(toMetadata);
}

export async function getArticleBySlug(
  slug: string,
): Promise<ArticleDetail | null> {
  await connection();
  const row = getArticleDb()
    .prepare(`${SELECT_DETAIL} WHERE a.slug = ?`)
    .get(slug) as DetailRow | undefined;
  return row ? toDetail(row) : null;
}

/**
 * The articles in `scope` matching `params`, in the order they ask for.
 * Without `perPage`, every match comes back as a single page.
 */
export async function searchArticles(
  params: ArticleSearchParams,
  scope: ArticleScope,
  perPage?: number,
): Promise<ArticlePage> {
  await connection();
  const db = getArticleDb();
  const where = combine([scopeCondition(scope), ...searchConditions(params)]);
  const orderBy = orderClause(params);

  if (perPage === undefined) {
    const items = withExcerpts(
      db,
      selectMetadata(db, where, orderBy.sql, orderBy.params),
      params,
    );
    return { items, currentPage: 1, totalPages: 1, totalCount: items.length };
  }

  const { total } = db
    .prepare(`SELECT COUNT(*) AS total FROM articles a WHERE ${where.sql}`)
    .get(...where.params) as { total: number };
  const { currentPage, totalPages } = resolvePage(params.page, total, perPage);

  const items = withExcerpts(
    db,
    selectMetadata(
      db,
      where,
      `${orderBy.sql} LIMIT ${perPage} OFFSET ${(currentPage - 1) * perPage}`,
      orderBy.params,
    ),
    params,
  );
  return { items, currentPage, totalPages, totalCount: total };
}

/** What the articles matching `params` can be narrowed by further, most articles first. */
export async function getArticleFilters(
  params: ArticleSearchParams,
  scope: ArticleScope,
): Promise<ArticleFilters> {
  await connection();
  const db = getArticleDb();
  const where = combine([scopeCondition(scope), ...searchConditions(params)]);
  const selectedTags = splitTags(getParam(params.tag)).map((tag) =>
    tag.toLowerCase(),
  );

  const options = (column: string, from: string) =>
    (
      db
        .prepare(
          `SELECT ${column} AS value, COUNT(*) AS count FROM ${from}
           WHERE ${where.sql} AND COALESCE(${column}, '') != ''
           GROUP BY ${column} ORDER BY count DESC, value`,
        )
        .all(...where.params) as ArticleFilters[FilterKey]
    ).map(({ value, count }) => ({ value, count }));

  return {
    // An article has one series and one category, so a second would leave none.
    series: getParam(params.series) ? [] : options("a.series", "articles a"),
    category: getParam(params.category)
      ? []
      : options("a.category", "articles a"),
    tag: options(
      "at.tag",
      "article_tags at JOIN articles a ON a.slug = at.slug",
    ).filter(({ value }) => !selectedTags.includes(value.toLowerCase())),
  };
}

/** The newest listed articles with their content, for the feed. */
export async function getLatestArticleDetails(
  limit: number,
): Promise<ArticleDetail[]> {
  await connection();
  const where = scopeCondition("listed");
  const rows = getArticleDb()
    .prepare(
      `${SELECT_DETAIL} WHERE ${where.sql}
       ORDER BY a.created_at DESC LIMIT ${limit}`,
    )
    .all(...where.params) as DetailRow[];
  return rows.map(toDetail);
}

/** Every article's body, drafts included; for finding unused images. */
export async function getArticleContents(): Promise<
  { slug: string; title: string; content: string }[]
> {
  await connection();
  const rows = getArticleDb()
    .prepare("SELECT slug, title, content FROM articles")
    .all() as { slug: string; title: string; content: string }[];
  // Rows have a null prototype, which Client Components reject.
  return rows.map(({ slug, title, content }) => ({ slug, title, content }));
}

/** Every tag, category and series, drafts included; for the editor's suggestions. */
export async function getTaxonomies(): Promise<Taxonomies> {
  await connection();
  const db = getArticleDb();

  const column = (sql: string) =>
    (db.prepare(sql).all() as { value: string }[]).map((row) => row.value);

  return {
    tags: column("SELECT DISTINCT tag AS value FROM article_tags ORDER BY 1"),
    categories: column(
      "SELECT DISTINCT category AS value FROM articles ORDER BY 1",
    ),
    series: column(
      `SELECT DISTINCT series AS value FROM articles
       WHERE COALESCE(series, '') != '' ORDER BY 1`,
    ),
  };
}

/** Categories of the listed articles with their counts, most articles first. */
export async function getCategoryCounts(): Promise<CategoryCount[]> {
  await connection();
  const where = scopeCondition("listed");
  const rows = getArticleDb()
    .prepare(
      `SELECT a.category, COUNT(*) AS count FROM articles a
       WHERE ${where.sql} GROUP BY a.category ORDER BY count DESC, a.category`,
    )
    .all(...where.params) as CategoryCount[];
  // Rows have a null prototype, which Client Components reject.
  return rows.map(({ category, count }) => ({ category, count }));
}

/** Tags of the listed articles with their counts, in name order. */
export async function getTagCounts(): Promise<TagCount[]> {
  await connection();
  const where = scopeCondition("listed");
  const rows = getArticleDb()
    .prepare(
      `SELECT t.tag, COUNT(*) AS count FROM article_tags t
       JOIN articles a ON a.slug = t.slug WHERE ${where.sql}
       GROUP BY t.tag ORDER BY t.tag`,
    )
    .all(...where.params) as TagCount[];
  // Rows have a null prototype, which Client Components reject.
  return rows.map(({ tag, count }) => ({ tag, count }));
}

/** The published articles on either side of `article` in its series. */
export async function getSeriesNeighbors(
  article: ArticleMetadata,
): Promise<SeriesNeighbors | null> {
  const { series, seriesOrder } = article;
  if (!series || seriesOrder === null) return null;

  await connection();
  const where = combine([
    scopeCondition("published"),
    { sql: "a.series = ?", params: [series] },
  ]);
  const articles = selectMetadata(
    getArticleDb(),
    where,
    "ORDER BY a.series_order",
  );
  const index = articles.findIndex((a) => a.slug === article.slug);

  return {
    series,
    previous: articles[index - 1] ?? null,
    next: articles[index + 1] ?? null,
  };
}

/** Fails rather than overwrite when the slug is taken. */
export async function createArticle(
  article: ArticleMetadata,
  content: string,
): Promise<void> {
  transaction((db) => {
    const seriesOrder = resolveSeriesOrder(db, article, null);
    db.prepare(
      `INSERT INTO articles (${ARTICLE_COLUMNS}, content)
       VALUES ($slug, $title, $category, $series, $seriesOrder,
         $createdAt, $published, $content)`,
    ).run(toParams({ ...article, seriesOrder }, content));
    insertTags(db, article.slug, article.tags);
  });
}

/** Updates an article; publishing a draft gives it a new slug. */
export async function updateArticle(
  article: ArticleMetadata,
  content: string,
): Promise<void> {
  transaction((db) => {
    const [existing] = selectMetadata(db, {
      sql: "a.slug = ?",
      params: [article.slug],
    });
    if (!existing) {
      throw new Error(`Article not found: ${article.slug}`);
    }

    const resolved = {
      ...article,
      seriesOrder: resolveSeriesOrder(db, article, existing),
    };
    const updated =
      !existing.published && resolved.published
        ? publishedNow(resolved)
        : resolved;

    // Tags go first and come back last, so the slug can change under them.
    db.prepare("DELETE FROM article_tags WHERE slug = ?").run(existing.slug);
    db.prepare(
      `UPDATE articles SET slug = $slug, title = $title, category = $category,
         series = $series, series_order = $seriesOrder,
         created_at = $createdAt, published = $published, content = $content
       WHERE slug = $oldSlug`,
    ).run({ ...toParams(updated, content), oldSlug: existing.slug });
    insertTags(db, updated.slug, updated.tags);
  });
}

// --- Query building ---

function scopeCondition(scope: ArticleScope): Condition {
  switch (scope) {
    case "listed":
      return {
        sql: "a.published = 1 AND a.slug != ?",
        params: [siteConfig.aboutSlug],
      };
    case "published":
      return { sql: "a.published = 1", params: [] };
    case "drafts":
      return { sql: "a.published = 0", params: [] };
  }
}

/** LIKE and NOCASE ignore case for ASCII letters only. */
function searchConditions(params: ArticleSearchParams): Condition[] {
  const conditions: Condition[] = [];
  const tag = getParam(params.tag);
  const series = getParam(params.series);
  const category = getParam(params.category);

  // Every term must appear somewhere, content included.
  for (const pattern of getSearchTerms(params).map(likePattern)) {
    conditions.push({
      sql: `(a.title LIKE ? ESCAPE '\\' OR a.slug LIKE ? ESCAPE '\\'
        OR a.category LIKE ? ESCAPE '\\' OR a.series LIKE ? ESCAPE '\\'
        OR a.content LIKE ? ESCAPE '\\'
        OR EXISTS (SELECT 1 FROM article_tags t
          WHERE t.slug = a.slug AND t.tag LIKE ? ESCAPE '\\'))`,
      params: Array(6).fill(pattern),
    });
  }

  // Comma-separated; an article must carry every tag.
  for (const searchTag of splitTags(tag)) {
    conditions.push({
      sql: `a.slug IN (SELECT slug FROM article_tags
        WHERE tag = ? COLLATE NOCASE)`,
      params: [searchTag],
    });
  }

  if (series) {
    conditions.push({ sql: "a.series = ? COLLATE NOCASE", params: [series] });
  }
  if (category) {
    conditions.push({
      sql: "a.category = ? COLLATE NOCASE",
      params: [category],
    });
  }
  return conditions;
}

function likePattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, "\\$&")}%`;
}

/** Missing values go last in either order; the slug breaks ties. */
function orderClause(params: ArticleSearchParams): Condition {
  const { field, order } = getSortConfig(params);
  if (order === "relevance") return relevanceClause(params);
  const column = SORT_COLUMNS[field] ?? "a.created_at";
  const direction = order === "asc" ? "ASC" : "DESC";
  return {
    sql: `ORDER BY COALESCE(${column}, '') = '', ${column} ${direction}, a.slug ${direction}`,
    params: [],
  };
}

/** Terms in the title count most, then tags, category and series; newest first among equals. */
function relevanceClause(params: ArticleSearchParams): Condition {
  const patterns = getSearchTerms(params).map(likePattern);
  const score = `(a.title LIKE ? ESCAPE '\\') * 2
    + (a.category LIKE ? ESCAPE '\\' OR COALESCE(a.series, '') LIKE ? ESCAPE '\\'
      OR EXISTS (SELECT 1 FROM article_tags t
        WHERE t.slug = a.slug AND t.tag LIKE ? ESCAPE '\\'))`;
  return {
    sql: `ORDER BY ${patterns.map(() => score).join(" + ")} DESC,
      a.created_at DESC, a.slug DESC`,
    params: patterns.flatMap((pattern) => Array(4).fill(pattern)),
  };
}

function combine(conditions: Condition[]): Condition {
  return {
    sql: conditions.map((c) => `(${c.sql})`).join(" AND "),
    params: conditions.flatMap((c) => c.params),
  };
}

// --- Helpers ---

function selectMetadata(
  db: DatabaseSync,
  where: Condition,
  suffix: string = "",
  suffixParams: SQLInputValue[] = [],
): ArticleMetadata[] {
  const rows = db
    .prepare(`${SELECT_METADATA} WHERE ${where.sql} ${suffix}`)
    .all(...where.params, ...suffixParams) as ArticleRow[];
  return rows.map(toMetadata);
}

/** Adds the text around the keyword to each article whose body has it. */
function withExcerpts(
  db: DatabaseSync,
  articles: ArticleMetadata[],
  params: ArticleSearchParams,
): ArticleListing[] {
  const terms = getSearchTerms(params);
  if (terms.length === 0) return articles;

  const select = db.prepare("SELECT content FROM articles WHERE slug = ?");
  return articles.map((article) => {
    const { content } = select.get(article.slug) as { content: string };
    return { ...article, excerpt: buildExcerpt(content, terms) };
  });
}

/**
 * A new order whenever the article is new to its series (created directly in
 * one, freshly assigned to one via edit, or moved between series) or its order
 * is missing — the old order no longer applies.
 */
function resolveSeriesOrder(
  db: DatabaseSync,
  article: ArticleMetadata,
  existing: ArticleMetadata | null,
): number | null {
  if (!article.series) return null;
  if (existing?.series === article.series && article.seriesOrder != null) {
    return article.seriesOrder;
  }
  const { next } = db
    .prepare(
      `SELECT COALESCE(MAX(series_order), -1) + 1 AS next FROM articles
       WHERE series = ? AND slug != ?`,
    )
    .get(article.series, article.slug) as { next: number };
  return next;
}

/** Draft to published: re-slugged and re-dated to the moment of publishing. */
function publishedNow(article: ArticleMetadata): ArticleMetadata {
  const now = new Date();
  return {
    ...article,
    slug: formatDateTimeCompact(now),
    createdAt: now.toISOString(),
  };
}

/** A tag given twice is kept once. */
function insertTags(db: DatabaseSync, slug: string, tags: string[]): void {
  const insert = db.prepare(
    "INSERT OR IGNORE INTO article_tags (slug, tag) VALUES (?, ?)",
  );
  for (const tag of tags) insert.run(slug, tag);
}

function toMetadata(row: ArticleRow): ArticleMetadata {
  return {
    slug: row.slug,
    title: row.title,
    category: row.category,
    series: row.series,
    seriesOrder: row.series_order,
    tags: JSON.parse(row.tags) as string[],
    createdAt: row.created_at,
    published: row.published !== 0,
  };
}

function toDetail(row: DetailRow): ArticleDetail {
  return { metadata: toMetadata(row), content: row.content };
}

function toParams(article: ArticleMetadata, content: string) {
  return {
    slug: article.slug,
    title: article.title,
    category: article.category,
    series: article.series,
    seriesOrder: article.seriesOrder,
    createdAt: article.createdAt,
    published: article.published ? 1 : 0,
    content,
  };
}
