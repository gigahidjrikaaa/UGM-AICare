import React from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

const MARKDOWN_COMPONENTS: Components = {
  a: ({ ...props }) => (
    <a {...props} target="_blank" rel="noopener noreferrer" className="break-all" />
  ),
  h1: ({ children, ...props }) => (
    <h2 {...props} className="text-base font-semibold text-ugm-gold mt-3 mb-1.5">
      {children}
    </h2>
  ),
  h2: ({ children, ...props }) => (
    <h3 {...props} className="text-sm font-semibold text-ugm-gold mt-2.5 mb-1">
      {children}
    </h3>
  ),
  h3: ({ children, ...props }) => (
    <h4 {...props} className="text-sm font-medium text-ugm-gold/90 mt-2 mb-1">
      {children}
    </h4>
  ),
  ul: ({ children, ...props }) => (
    <ul {...props} className="my-2 pl-4 space-y-1 list-disc marker:text-ugm-gold/60">
      {children}
    </ul>
  ),
  ol: ({ children, ...props }) => (
    <ol {...props} className="my-2 pl-4 space-y-1 list-decimal marker:text-ugm-gold/60">
      {children}
    </ol>
  ),
  li: ({ children, ...props }) => (
    <li {...props} className="my-0.5 leading-relaxed">
      {children}
    </li>
  ),
  p: ({ children, ...props }) => (
    <p {...props} className="my-1.5 leading-relaxed">
      {children}
    </p>
  ),
  strong: ({ children, ...props }) => (
    <strong {...props} className="font-semibold text-ugm-gold">
      {children}
    </strong>
  ),
  em: ({ children, ...props }) => (
    <em {...props} className="italic text-white/80">
      {children}
    </em>
  ),
  del: ({ children, ...props }) => (
    <del {...props} className="line-through text-white/50">
      {children}
    </del>
  ),
  code: ({ children, ...props }) => (
    <code {...props} className="rounded bg-white/10 px-1 py-0.5 text-[12px] text-ugm-gold/90">
      {children}
    </code>
  ),
  blockquote: ({ children, ...props }) => (
    <blockquote
      {...props}
      className="my-2 border-l-2 border-ugm-gold/50 pl-3 italic text-white/70"
    >
      {children}
    </blockquote>
  ),
  pre: ({ children, ...props }) => (
    <pre
      {...props}
      className="my-2 overflow-x-auto rounded-lg bg-black/30 border border-white/10 p-2 text-[11px] leading-relaxed [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-white/90"
    >
      {children}
    </pre>
  ),
  table: ({ children, ...props }) => (
    <div className="my-2 overflow-x-auto">
      <table {...props} className="w-full border-collapse">
        {children}
      </table>
    </div>
  ),
  th: ({ children, ...props }) => (
    <th
      {...props}
      className="border-b border-white/20 px-2 py-1 text-left font-semibold text-ugm-gold/90"
    >
      {children}
    </th>
  ),
  td: ({ children, ...props }) => (
    <td {...props} className="border-b border-white/5 px-2 py-1 align-top">
      {children}
    </td>
  ),
  hr: ({ ...props }) => <hr {...props} className="my-3 border-white/10" />,
};

export const MarkdownContent = React.memo(function MarkdownContent({
  content,
}: {
  content: string;
}) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={MARKDOWN_COMPONENTS}>
      {content}
    </ReactMarkdown>
  );
});
