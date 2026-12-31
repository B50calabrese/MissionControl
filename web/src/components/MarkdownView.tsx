import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownViewProps {
  content: string;
  emptyText?: string;
}

export function MarkdownView({ content, emptyText = 'No content recorded yet.' }: MarkdownViewProps) {
  if (!content.trim()) {
    return <p className="mono-muted">{emptyText}</p>;
  }

  return (
    <div className="markdown-body">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}
