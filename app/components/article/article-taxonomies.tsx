import type {
  ArticleMetadata,
  ArticleSearchParams,
  FilterKey,
} from "@/app/lib/article/article-types";
import { getSearchTerms, taxonomyHref } from "@/app/lib/article/article-utils";
import { Tag } from "@/app/components/ui/tag";

type ArticleTaxonomiesProps = {
  article: ArticleMetadata;
  basePath?: string;
  /** The search in effect, which the links narrow further. */
  searchParams?: ArticleSearchParams;
  className?: string;
};

/** The article's series, category and tags, each linking to its filtered list. */
export function ArticleTaxonomies({
  article,
  basePath = "/articles",
  searchParams = {},
  className = "",
}: ArticleTaxonomiesProps) {
  const { category, series, tags } = article;
  const terms = getSearchTerms(searchParams);
  const href = (key: FilterKey, value: string) =>
    taxonomyHref(basePath, key, value, searchParams);

  return (
    <div className={`flex flex-wrap gap-x-3 gap-y-1 ${className}`.trim()}>
      {series && (
        <Tag
          label={series}
          href={href("series", series)}
          variant="series"
          terms={terms}
        />
      )}

      <Tag
        label={category}
        href={href("category", category)}
        variant="category"
        terms={terms}
      />

      {tags.map((tag) => (
        <Tag key={tag} label={tag} href={href("tag", tag)} terms={terms} />
      ))}
    </div>
  );
}
