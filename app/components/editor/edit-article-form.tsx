"use client";

import { Save, FileText, Check } from "lucide-react";
import type {
  ArticleFilters,
  ArticleMetadata,
} from "@/app/lib/article/article-types";
import { TaxonomyPicker } from "@/app/components/editor/taxonomy-picker";
import { MarkdownField } from "@/app/components/markdown/markdown-field";
import { Button } from "@/app/components/ui/button";
import { useArticleEditor } from "@/app/lib/editor/use-article-editor";

type EditArticleFormProps = {
  metadata: ArticleMetadata;
  content: string;
  action: (formData: FormData) => Promise<void>;
  articles: ArticleMetadata[];
  taxonomies: ArticleFilters;
};

/** The create and edit form; MarkdownField handles the body and its preview. */
export function EditArticleForm({
  metadata,
  content,
  action,
  articles,
  taxonomies,
}: EditArticleFormProps) {
  const {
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
  } = useArticleEditor({
    metadata,
    initialContent: content,
    action,
    articles,
  });
  const { published } = metadata;
  const publishLabel = published ? "Save Changes" : "Publish";

  return (
    <form action={handleSubmitAction} className="space-y-8 pb-20">
      <div className="space-y-5">
        <input
          type="text"
          id="title"
          name="title"
          aria-label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          placeholder="Article title"
          autoComplete="off"
          className="w-full pt-1.5 pb-2.5 bg-transparent border-b border-gray-200 text-2xl focus:outline-none focus:border-sky-600 transition-colors placeholder:text-gray-400"
        />
        <dl className="grid gap-x-3 gap-y-1.5 rounded-lg border border-gray-200 px-5 py-4 sm:grid-cols-[4.5rem_1fr] sm:gap-y-3">
          <TaxonomyPicker
            name="series"
            title="Series"
            variant="series"
            values={series ? [series] : []}
            options={taxonomies.series}
            onChange={([value = ""]) => handleSeriesChange(value)}
            placeholder="None"
          />
          <TaxonomyPicker
            name="category"
            title="Category"
            variant="category"
            values={category ? [category] : []}
            options={taxonomies.category}
            onChange={([value = ""]) => setCategory(value)}
            placeholder="Choose or type"
            required
          />
          <TaxonomyPicker
            name="tags"
            title="Tags"
            variant="tag"
            values={tags}
            options={taxonomies.tag}
            onChange={setTags}
            placeholder="Add tag"
            multiple
          />
        </dl>
      </div>

      <MarkdownField value={currentContent} onChange={setCurrentContent} />

      <div className="flex justify-end gap-3">
        {!published && (
          <Button
            type="submit"
            name="intent"
            value="draft"
            icon={FileText}
            variant="round"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving..." : "Save Draft"}
          </Button>
        )}
        <Button
          type="submit"
          name="intent"
          value="publish"
          icon={published ? Save : Check}
          variant="roundStrong"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Saving..." : publishLabel}
        </Button>
      </div>
    </form>
  );
}
