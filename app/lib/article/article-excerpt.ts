import type { Nodes } from "mdast";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit, SKIP } from "unist-util-visit";

/** Characters kept before the first match, and in all. */
const LEAD = 30;
const LENGTH = 140;

const processor = unified().use(remarkParse).use(remarkGfm).use(remarkMath);

/**
 * The part of an article's body around the search terms, as plain text. The
 * passage with the most terms wins; code and diagrams only when no prose has any.
 */
export function buildExcerpt(
  content: string,
  terms: string[],
): string | undefined {
  const { prose, code } = collectPassages(content);
  const passage = bestPassage(prose, terms) ?? bestPassage(code, terms);
  if (!passage) return undefined;

  const start = Math.max(0, passage.index - LEAD);
  const end = start + LENGTH;
  return [
    start > 0 ? "…" : "",
    passage.text.slice(start, end),
    end < passage.text.length ? "…" : "",
  ].join("");
}

function bestPassage(
  passages: string[],
  terms: string[],
): { text: string; index: number } | undefined {
  let best: { text: string; index: number; score: number } | undefined;
  for (const text of passages) {
    const lower = text.toLowerCase();
    const found = terms
      .map((term) => lower.indexOf(term.toLowerCase()))
      .filter((index) => index >= 0);
    if (found.length > (best?.score ?? 0)) {
      best = { text, index: Math.min(...found), score: found.length };
    }
  }
  return best;
}

function collectPassages(content: string): { prose: string[]; code: string[] } {
  const prose: string[] = [];
  const code: string[] = [];
  visit(processor.parse(content), (node) => {
    if (node.type === "code") {
      code.push(collapse(node.value));
    } else if (
      node.type === "paragraph" ||
      node.type === "heading" ||
      node.type === "tableRow"
    ) {
      prose.push(collapse(textOf(node)));
      return SKIP;
    }
  });
  return { prose, code };
}

/** The visible text; images and raw HTML are left out. */
function textOf(node: Nodes): string {
  if (node.type === "break") return " ";
  if (node.type === "html") return "";
  if ("value" in node) return node.value;
  if (!("children" in node)) return "";
  return node.children
    .map(textOf)
    .join(node.type === "tableRow" ? " " : "");
}

function collapse(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}
