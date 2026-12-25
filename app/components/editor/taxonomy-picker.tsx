"use client";

import { useId } from "react";
import { Tag } from "@/app/components/ui/tag";
import type {
  ArticleFilters,
  FilterKey,
} from "@/app/lib/article/article-types";
import { useTaxonomyPicker } from "@/app/lib/editor/use-taxonomy-picker";

type TaxonomyPickerProps = {
  /** The form field's name; its values are joined with commas. */
  name: string;
  title: string;
  variant: FilterKey;
  values: string[];
  options: ArticleFilters[FilterKey];
  onChange: (values: string[]) => void;
  placeholder: string;
  multiple?: boolean;
  required?: boolean;
};

/** A row of the editor's panel: the picked values, and options to add on focus. */
export function TaxonomyPicker({
  name,
  title,
  variant,
  values,
  options,
  onChange,
  placeholder,
  multiple = false,
  required = false,
}: TaxonomyPickerProps) {
  const id = useId();
  const listId = `${id}-list`;
  const optionId = (index: number) => `${id}-option-${index}`;
  const {
    query,
    open,
    choices,
    activeIndex,
    hiddenCount,
    openOptions,
    showAllOptions,
    pick,
    remove,
    handleChange,
    handleBlur,
    handleKeyDown,
  } = useTaxonomyPicker({ values, options, multiple, onChange });

  return (
    <>
      <dt className="text-sm text-muted sm:py-0.5">
        <label htmlFor={id}>{title}</label>
      </dt>
      <dd className="relative flex flex-wrap items-center gap-x-3 gap-y-1 pb-2.5 last:pb-0 sm:pb-0">
        <input type="hidden" name={name} value={values.join(", ")} />
        {values.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => remove(value)}
            aria-label={`Remove ${value}`}
            className="flex cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-sky-500"
          >
            <Tag label={value} variant={variant} removable />
          </button>
        ))}
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && activeIndex >= 0 ? optionId(activeIndex) : undefined
          }
          value={query}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={openOptions}
          onClick={openOptions}
          onBlur={handleBlur}
          required={required && values.length === 0}
          placeholder={
            multiple || values.length === 0 ? placeholder : undefined
          }
          autoComplete="off"
          className="flex-1 min-w-24 py-0.5 bg-transparent text-sm focus:outline-none placeholder:text-gray-400"
        />
        {/* Over the page, so that opening it moves nothing. Keeping the focus
            in the input keeps it open. */}
        <div
          hidden={!open}
          onMouseDown={(e) => e.preventDefault()}
          className="absolute inset-x-0 top-full z-10 mt-1.5 rounded-lg border border-gray-200 bg-white p-2 shadow-lg sm:-inset-x-3"
        >
          <div className="flex flex-wrap items-center gap-1">
            <ul
              id={listId}
              role="listbox"
              aria-label={title}
              className="contents"
            >
              {choices.map(({ value, count }, index) => (
                <li
                  key={value}
                  id={optionId(index)}
                  role="option"
                  aria-selected={index === activeIndex}
                  onClick={() => pick(value)}
                  className={`flex cursor-pointer rounded-sm px-2 py-1 hover:bg-gray-50 ${index === activeIndex ? "bg-gray-100" : ""}`}
                >
                  {count === undefined ? (
                    <span className="text-xs">Create “{value}”</span>
                  ) : (
                    <Tag label={value} variant={variant} count={count} />
                  )}
                </li>
              ))}
            </ul>
            {hiddenCount > 0 && (
              <button
                type="button"
                tabIndex={-1}
                onClick={showAllOptions}
                className="px-2 py-1 text-xs text-muted hover:text-foreground transition-colors cursor-pointer"
              >
                {`+${hiddenCount} more`}
              </button>
            )}
          </div>
        </div>
      </dd>
    </>
  );
}
