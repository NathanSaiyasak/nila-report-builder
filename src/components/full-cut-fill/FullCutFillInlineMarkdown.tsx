import type { ReactNode } from "react";

/**
 * Keep persisted rich-text markers line-oriented. Browsers can create one
 * `<strong>` element across a line break; converting that DOM directly to
 * Markdown produces `**…\n**`, which cannot be rendered as inline bold.
 */
export function normalizeRichTextMarkdown(value: string): string {
  return value
    .replace(/\*{4,}/g, "**")
    .replace(/\*\*([\s\S]*?)\*\*/g, (_match, content: string) =>
      content
        .replace(/\*\*/g, "")
        .split("\n")
        .map((line) => (line ? `**${line}**` : ""))
        .join("\n"),
    )
    .replace(/^\s*\*\*\s*$/gm, "")
    .replace(/\n{3,}/g, "\n\n");
}

export function renderInlineMarkdown(text: string): ReactNode[] {
  const tokens = normalizeRichTextMarkdown(text).split(
    /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g,
  );
  return tokens.filter(Boolean).map((token, index) => {
    if (token.startsWith("**") && token.endsWith("**")) {
      return <strong key={index}>{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith("*") && token.endsWith("*")) {
      return <em key={index}>{token.slice(1, -1)}</em>;
    }
    const link = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (link) {
      return (
        <a
          key={index}
          href={link[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#0869D8] underline"
        >
          {link[1]}
        </a>
      );
    }
    return token;
  });
}
