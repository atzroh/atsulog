import { useState } from "react";
import type { ArticleMetadata } from "@/app/lib/article/article-types";
import { suggestSeriesDefaults } from "@/app/lib/article/article-utils";
import { useNavigationGuard } from "@/app/lib/editor/use-navigation-guard";

export function useArticleEditor({
  metadata,
  initialContent,
  action,
  articles,
}: {
  metadata: ArticleMetadata;
  initialContent: string;
  action: (formData: FormData) => Promise<void>;
  articles: ArticleMetadata[];
}) {
  const [currentContent, setCurrentContent] = useState(initialContent);
  const [title, setTitle] = useState(metadata.title);
  const [series, setSeries] = useState(metadata.series ?? "");
  const [category, setCategory] = useState(metadata.category);
  const [tags, setTags] = useState(metadata.tags);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isDirty =
    (currentContent !== initialContent ||
      title !== metadata.title ||
      series !== (metadata.series ?? "") ||
      category !== metadata.category ||
      tags.join() !== metadata.tags.join()) &&
    !isSubmitting;

  useNavigationGuard(isDirty);

  const handleSubmitAction = async (formData: FormData) => {
    setIsSubmitting(true);
    try {
      await action(formData);
    } catch (error) {
      setIsSubmitting(false);
      throw error;
    }
  };

  /** Joining a series fills the fields still empty. */
  const handleSeriesChange = (newSeries: string) => {
    setSeries(newSeries);
    if (newSeries === "") return;

    const suggestion = suggestSeriesDefaults(newSeries, articles, {
      title,
      category,
      tags,
    });
    if (suggestion.title !== undefined) setTitle(suggestion.title);
    if (suggestion.category !== undefined) setCategory(suggestion.category);
    if (suggestion.tags !== undefined) setTags(suggestion.tags);
  };

  return {
    currentContent,
    title,
    series,
    category,
    tags,
    isSubmitting,
    setCurrentContent,
    setTitle,
    setCategory,
    setTags,
    handleSeriesChange,
    handleSubmitAction,
  };
}
