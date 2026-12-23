import { Calendar } from "lucide-react";
import { formatDate } from "@/app/lib/date-format";
import type { ArticleMetadata } from "@/app/lib/article/article-types";

type ArticleMetaProps = {
  article: ArticleMetadata;
  className?: string;
};

/** The created date; the icon sits a shade lighter than the digits. */
export function ArticleMeta({ article, className = "" }: ArticleMetaProps) {
  return (
    <div
      className={`flex items-center text-sm text-muted tabular-nums ${className}`}
      title="Created At"
    >
      <Calendar className="size-3.5 mr-1.5 text-gray-400" aria-hidden="true" />
      <span>{formatDate(article.createdAt)}</span>
    </div>
  );
}
