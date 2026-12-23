"use client";

import { useState } from "react";
import { Tag } from "@/app/components/ui/tag";
import type {
  ArticleFilters,
  ArticleSearchParams,
  FilterKey,
} from "@/app/lib/article/article-types";
import { taxonomyHref } from "@/app/lib/article/article-utils";

const GROUPS: { key: FilterKey; title: string }[] = [
  { key: "series", title: "Series" },
  { key: "category", title: "Category" },
  { key: "tag", title: "Tags" },
];

/** Options shown in a group before "more". */
const VISIBLE_OPTIONS = 14;

type FilterPanelProps = {
  id: string;
  filters: ArticleFilters;
  searchParams: ArticleSearchParams;
  basePath: string;
};

/** The filters that can still be added, each with the articles it would leave. */
export function FilterPanel({ id, filters, ...rest }: FilterPanelProps) {
  const groups = GROUPS.filter(({ key }) => filters[key].length > 0);

  return (
    <div id={id} className="rounded-lg border border-gray-200 px-5 py-4">
      {groups.length === 0 ? (
        <p className="text-sm text-muted">No more filters.</p>
      ) : (
        <dl className="grid gap-x-3 gap-y-1.5 sm:grid-cols-[4.5rem_1fr] sm:gap-y-3.5">
          {groups.map(({ key, title }) => (
            <FilterGroup
              key={key}
              filterKey={key}
              title={title}
              options={filters[key]}
              {...rest}
            />
          ))}
        </dl>
      )}
    </div>
  );
}

function FilterGroup({
  filterKey,
  title,
  options,
  searchParams,
  basePath,
}: Pick<FilterPanelProps, "searchParams" | "basePath"> & {
  filterKey: FilterKey;
  title: string;
  options: ArticleFilters[FilterKey];
}) {
  const [showAll, setShowAll] = useState(false);
  const hiddenCount = options.length - VISIBLE_OPTIONS;

  return (
    <>
      <dt className="text-sm text-muted">{title}</dt>
      <dd className="flex flex-wrap items-center gap-x-4 gap-y-2 pb-2.5 last:pb-0 sm:pb-0">
        {(showAll ? options : options.slice(0, VISIBLE_OPTIONS)).map(
          ({ value, count }) => (
            <Tag
              key={value}
              label={value}
              href={taxonomyHref(basePath, filterKey, value, searchParams)}
              variant={filterKey}
              count={count}
              scroll={false}
            />
          ),
        )}
        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="text-xs text-muted hover:text-foreground transition-colors cursor-pointer"
          >
            {showAll ? "Show less" : `+${hiddenCount} more`}
          </button>
        )}
      </dd>
    </>
  );
}
