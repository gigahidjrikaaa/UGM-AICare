import React from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

const MARKDOWN_COMPONENTS: Components = {
  a: ({ ...props }) => (
    <a
      {...props}
      target="_blank"
      rel="noopener noreferrer"
      className="break-all text-[#8BB8E8] underline decoration-[#8BB8E8]/40 underline-offset-2 [@media(hover:hover)_and_(pointer:fine)]:hover:decoration-[#8BB8E8]"
    />
  ),
  h1: ({ children, ...props }) => (
    <h2 {...props} className="mt-3 mb-1.5 text-base font-semibold text-[#F8FAFC]">
      {children}
    </h2>
  ),
  h2: ({ children, ...props }) => (
    <h3 {...props} className="mt-2.5 mb-1 text-sm font-semibold text-[#F8FAFC]">
      {children}
    </h3>
  ),
  h3: ({ children, ...props }) => (
    <h4 {...props} className="mt-2 mb-1 text-sm font-medium text-[#FFCA40]">
      {children}
    </h4>
  ),
  ul: ({ children, ...props }) => (
    <ul {...props} className="my-2 list-disc space-y-1 pl-4 marker:text-[#FFCA40]/70">
      {children}
    </ul>
  ),
  ol: ({ children, ...props }) => (
    <ol {...props} className="my-2 list-decimal space-y-1 pl-4 marker:text-[#FFCA40]/70">
      {children}
    </ol>
  ),
  li: ({ children, ...props }) => (
    <li {...props} className="my-0.5 leading-relaxed">
      {children}
    </li>
  ),
  p: ({ children, ...props }) => (
    <p {...props} className="my-1.5 leading-relaxed first:mt-0 last:mb-0">
      {children}
    </p>
  ),
  strong: ({ children, ...props }) => (
    <strong {...props} className="font-semibold text-[#F8FAFC]">
      {children}
    </strong>
  ),
  em: ({ children, ...props }) => (
    <em {...props} className="italic text-[#EFE6D5]/85">
      {children}
    </em>
  ),
  del: ({ children, ...props }) => (
    <del {...props} className="text-slate-400 line-through">
      {children}
    </del>
  ),
  code: ({ children, ...props }) => (
    <code
      {...props}
      className="rounded-md border border-white/10 bg-[#021029] px-1.5 py-0.5 font-mono text-[12px] text-[#FFCA40]"
    >
      {children}
    </code>
  ),
  blockquote: ({ children, ...props }) => (
    <blockquote
      {...props}
      className="my-2 rounded-r-lg border-l-2 border-[#8BB8E8]/50 bg-[#021029]/65 py-1.5 pl-3 pr-2 italic text-slate-300"
    >
      {children}
    </blockquote>
  ),
  pre: ({ children, ...props }) => (
    <pre
      {...props}
      className="my-2 overflow-x-auto rounded-xl border border-white/10 bg-[#021029] p-3 font-mono text-[11px] leading-relaxed [&_code]:border-0 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-[#EFE6D5]"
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
      className="border-b border-white/15 px-2 py-1.5 text-left font-semibold text-[#F8FAFC]"
    >
      {children}
    </th>
  ),
  td: ({ children, ...props }) => (
    <td {...props} className="border-b border-white/10 px-2 py-1.5 align-top">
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
