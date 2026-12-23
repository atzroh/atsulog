"use client";

import { ListFilter, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import Form from "next/form";
import { ActiveFilters } from "@/app/components/article/active-filters";
import { FilterPanel } from "@/app/components/article/filter-panel";
import type {
  ArticleFilters,
  ArticleSearchParams,
} from "@/app/lib/article/article-types";
import {
  buildArticleSearchUrl,
  getParam,
  splitTags,
} from "@/app/lib/article/article-utils";

type ArticleSearchFormProps = {
  searchParams: ArticleSearchParams;
  /** What the current search can be narrowed by. */
  filters: ArticleFilters;
  action?: string;
};

/** next/form turns the keyword into a query param and prefetches the result. */
export function ArticleSearchForm({
  searchParams,
  filters,
  action = "/articles",
}: ArticleSearchFormProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const panelId = useId();

  return (
    <section className="space-y-4">
      <KeywordForm
        key={JSON.stringify(searchParams)}
        searchParams={searchParams}
        action={action}
        filtersOpen={filtersOpen}
        onToggleFilters={() => setFiltersOpen(!filtersOpen)}
        panelId={panelId}
      />
      <ActiveFilters searchParams={searchParams} basePath={action} />
      {filtersOpen && (
        <FilterPanel
          id={panelId}
          filters={filters}
          searchParams={searchParams}
          basePath={action}
        />
      )}
    </section>
  );
}

/** Submitted with Enter, keeping the filters and order; the X clears only the keyword. */
function KeywordForm({
  searchParams,
  action,
  filtersOpen,
  onToggleFilters,
  panelId,
}: {
  searchParams: ArticleSearchParams;
  action: string;
  filtersOpen: boolean;
  onToggleFilters: () => void;
  panelId: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const keyword = getParam(searchParams.keyword);
  const [value, setValue] = useState(keyword);
  const filterCount =
    splitTags(getParam(searchParams.tag)).length +
    (getParam(searchParams.category) ? 1 : 0) +
    (getParam(searchParams.series) ? 1 : 0);

  const clear = () => {
    setValue("");
    inputRef.current?.focus();
    if (keyword) {
      router.push(
        buildArticleSearchUrl(action, searchParams, {
          keyword: null,
          page: null,
        }),
      );
    }
  };

  return (
    <Form
      action={action}
      className="flex items-center gap-2.5 h-12 pl-4.5 pr-1.5 bg-white border border-gray-200 rounded-full transition-[color,background-color,border-color,box-shadow] hover:border-gray-300 focus-within:border-sky-300 focus-within:ring-4 focus-within:ring-sky-500/10"
    >
      {(["tag", "category", "series", "order"] as const).map((key) => {
        const param = getParam(searchParams[key]);
        return (
          param && <input key={key} type="hidden" name={key} value={param} />
        );
      })}
      <Search className="size-4.5 shrink-0 text-muted" aria-hidden="true" />
      <label htmlFor="keyword" className="sr-only">
        Keyword
      </label>
      <input
        ref={inputRef}
        id="keyword"
        name="keyword"
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search articles"
        autoComplete="off"
        enterKeyHint="search"
        className="flex-1 min-w-0 bg-transparent text-base focus:outline-none placeholder:text-gray-400"
      />
      {value && (
        <button
          type="button"
          onClick={clear}
          aria-label="Clear"
          className="flex items-center justify-center size-9 shrink-0 rounded-full text-muted hover:bg-gray-100 hover:text-foreground transition-colors focus-visible:outline-2 focus-visible:outline-sky-500"
        >
          <X className="size-4.5" aria-hidden="true" />
        </button>
      )}
      <button
        type="button"
        onClick={onToggleFilters}
        aria-expanded={filtersOpen}
        aria-controls={panelId}
        className={`flex h-9 shrink-0 items-center gap-2 rounded-full px-2.5 text-[13px] uppercase tracking-wider transition-colors cursor-pointer hover:text-foreground sm:px-3.5 [&>svg]:size-[18px] sm:[&>svg]:size-4 ${filtersOpen ? "bg-gray-100" : ""} ${filtersOpen || filterCount > 0 ? "text-foreground" : "text-muted"}`}
      >
        <ListFilter aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Filter</span>
        {filterCount > 0 && <span>{filterCount}</span>}
      </button>
    </Form>
  );
}
