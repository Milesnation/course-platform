"use client";

import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/**
 * Safe GitHub Flavored Markdown renderer (tables, task lists, fenced code blocks,
 * links) sanitized via rehype-sanitize and styled with Tailwind Typography.
 */
export function MarkdownRenderer({
  content,
  className,
}: MarkdownRendererProps) {
  if (!content.trim()) {
    return null;
  }

  return (
    <div
      className={cn(
        "prose prose-sm dark:prose-invert max-w-none",
        "prose-headings:tracking-[-0.02em] prose-headings:font-semibold prose-headings:text-foreground",
        "prose-p:text-foreground/90 prose-p:leading-7",
        "prose-a:text-primary prose-a:no-underline hover:prose-a:underline",
        "prose-code:rounded prose-code:bg-secondary/70 prose-code:px-1.5 prose-code:py-0.5 prose-code:font-mono prose-code:text-[0.82em] prose-code:before:content-none prose-code:after:content-none",
        "prose-pre:rounded-xl prose-pre:border prose-pre:border-border prose-pre:bg-card prose-pre:p-4",
        "prose-blockquote:border-l-primary prose-blockquote:text-muted-foreground",
        className
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={{
          a: ({ href, children, ...props }) => {
            const safeHref =
              typeof href === "string" &&
              (href.startsWith("https://") ||
                href.startsWith("http://") ||
                href.startsWith("/") ||
                href.startsWith("#"))
                ? href
                : undefined;
            return (
              <a
                {...props}
                href={safeHref}
                target={safeHref?.startsWith("http") ? "_blank" : undefined}
                rel={
                  safeHref?.startsWith("http")
                    ? "noopener noreferrer"
                    : undefined
                }
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
