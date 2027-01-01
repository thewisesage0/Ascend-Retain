import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/** Author-written text, shown safely: no raw HTML is ever passed through, links are marked as outside links. */
export default function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml components={{ a: ({ href, children: c }) => <a href={href} rel="noopener noreferrer nofollow" target={href?.startsWith('/') ? undefined : '_blank'}>{c}</a> }}>
      {children}
    </ReactMarkdown>
  );
}
