/** `text` with every occurrence of the terms marked, ignoring case. */
export function Highlight({ text, terms }: { text: string; terms: string[] }) {
  if (terms.length === 0) return text;

  const pattern = terms
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");

  // Splitting on a capture group leaves the matches at the odd places.
  return text.split(new RegExp(`(${pattern})`, "gi")).map((part, i) =>
    i % 2 ? (
      <mark key={i} className="rounded-xs bg-yellow-200 text-inherit">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}
