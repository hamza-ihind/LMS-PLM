import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** Renders admin-written Markdown. Raw HTML is ignored, so content can't inject scripts. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-plm">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children: c }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {c}
            </a>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
