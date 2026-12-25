import { useState } from "react";
import type {
  ArticleFilters,
  FilterKey,
} from "@/app/lib/article/article-types";
import { splitTags } from "@/app/lib/article/article-utils";

type TaxonomyOption = ArticleFilters[FilterKey][number];

/** Options shown before "more". */
const VISIBLE_OPTIONS = 14;

/**
 * Picks values from `options` or adds new ones. Without `multiple`, a pick
 * replaces the value.
 */
export function useTaxonomyPicker({
  values,
  options,
  multiple,
  onChange,
}: {
  values: string[];
  options: TaxonomyOption[];
  multiple: boolean;
  onChange: (values: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const typed = query.trim();
  const matches = findMatches(typed, options, values);
  const visible =
    showAll || typed ? matches : matches.slice(0, VISIBLE_OPTIONS);
  const known = [...values, ...options.map(({ value }) => value)];
  const canCreate = typed !== "" && !known.some((v) => isSame(v, typed));
  /** The options on screen; the one without a count creates the typed value. */
  const choices: { value: string; count?: number }[] = canCreate
    ? [...visible, { value: typed }]
    : visible;

  const reset = () => {
    setQuery("");
    setActiveIndex(-1);
  };

  /** Adds `text`, in the spelling already in use if there is one. */
  const add = (text: string) => {
    const added = (multiple ? splitTags(text) : [text.trim()])
      .filter(Boolean)
      .map((value) => known.find((v) => isSame(v, value)) ?? value);
    reset();
    if (added.length === 0) return;
    onChange(multiple ? [...new Set([...values, ...added])] : added);
  };

  const pick = (value: string) => {
    add(value);
    setOpen(multiple);
  };

  const remove = (value: string) => onChange(values.filter((v) => v !== value));

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setOpen(true);
    if (multiple && value.includes(",")) {
      add(value);
      return;
    }
    setQuery(value);
    setActiveIndex(value.trim() ? 0 : -1);
  };

  /** Text left in the input is added, so that saving never drops it. */
  const handleBlur = () => {
    add(query);
    setOpen(false);
    setShowAll(false);
  };

  const move = (step: 1 | -1) => {
    setOpen(true);
    if (choices.length === 0) return;
    const from = activeIndex < 0 && step < 0 ? 0 : activeIndex;
    setActiveIndex((from + step + choices.length) % choices.length);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // Enter and the arrows belong to the IME while it is converting.
    if (e.nativeEvent.isComposing) return;

    switch (e.key) {
      case "ArrowDown":
      case "ArrowUp":
        e.preventDefault();
        move(e.key === "ArrowDown" ? 1 : -1);
        break;
      case "ArrowRight":
      case "ArrowLeft":
        // With text in the input, these move the caret.
        if (query) return;
        e.preventDefault();
        move(e.key === "ArrowRight" ? 1 : -1);
        break;
      case "Enter":
        // Never submits the form.
        e.preventDefault();
        pick((open && choices[activeIndex]?.value) || query);
        break;
      case "Escape":
        reset();
        setOpen(false);
        break;
      case "Backspace":
        if (!query && values.length > 0) remove(values[values.length - 1]);
        break;
    }
  };

  return {
    query,
    open: open && choices.length > 0,
    choices,
    activeIndex,
    hiddenCount: matches.length - visible.length,
    openOptions: () => setOpen(true),
    showAllOptions: () => setShowAll(true),
    pick,
    remove,
    handleChange,
    handleBlur,
    handleKeyDown,
  };
}

function isSame(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

/** The options not yet picked that contain `typed`, an exact match first. */
function findMatches(
  typed: string,
  options: TaxonomyOption[],
  values: string[],
): TaxonomyOption[] {
  return options
    .filter(
      ({ value }) =>
        !values.includes(value) &&
        value.toLowerCase().includes(typed.toLowerCase()),
    )
    .sort(
      (a, b) => Number(isSame(b.value, typed)) - Number(isSame(a.value, typed)),
    );
}
