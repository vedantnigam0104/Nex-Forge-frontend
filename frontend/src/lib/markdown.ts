const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const KEYWORDS =
  /\b(const|let|var|function|return|if|else|for|while|import|export|from|default|class|extends|new|await|async|try|catch|throw|typeof|instanceof|interface|type|enum|implements|public|private|protected|static|readonly|void|null|undefined|true|false|this|super|yield|as|in|of|break|continue|switch|case|do|delete|void)\b/g;

export const highlightCode = (code: string): string => {
  let html = escapeHtml(code);
  html = html.replace(/(\/\/[^\n]*)/g, '<span class="token-comment">$1</span>');
  html = html.replace(/('[^'\n]*'|"[^"\n]*"|`[^`\n]*`)/g, '<span class="token-string">$1</span>');
  html = html.replace(KEYWORDS, '<span class="token-keyword">$1</span>');
  html = html.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="token-number">$1</span>');
  html = html.replace(
    /\b([A-Za-z_$][\w$]*)(?=\()/g,
    '<span class="token-function">$1</span>'
  );
  html = html.replace(
    /(?:^|\n)((?:\/\/.*\n?)*)/g,
    (m) => m
  );
  return html;
};

export type MdBlock =
  | { type: 'code'; lang: string; content: string }
  | { type: 'text'; content: string };

export const splitFences = (md: string): MdBlock[] => {
  const blocks: MdBlock[] = [];
  const regex = /```(\w*)\n([\s\S]*?)```/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(md)) !== null) {
    if (match.index > lastIdx) {
      blocks.push({ type: 'text', content: md.slice(lastIdx, match.index) });
    }
    blocks.push({ type: 'code', lang: match[1] || 'text', content: match[2] });
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < md.length) {
    blocks.push({ type: 'text', content: md.slice(lastIdx) });
  }
  return blocks;
};

export const renderInline = (md: string): string => {
  let html = escapeHtml(md);
  html = html.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
  html = html.replace(/\*\*\*([^*]+)\*\*\*/g, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  html = html.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    '<a href="$2" class="text-accent-400 underline underline-offset-2" rel="noopener noreferrer" target="_blank">$1</a>'
  );
  return html;
};

export const renderBlock = (md: string): string => {
  const lines = md.split('\n');
  let html = '';
  let inList = false;
  let inOrderedList = false;
  let tableRows: string[][] = [];

  const flushTable = () => {
    if (!tableRows.length) return;
    const [header, ...rows] = tableRows;
    html += '<div class="overflow-x-auto my-3"><table class="w-full text-sm border-collapse">';
    html += '<thead><tr>' + header.map((c) => `<th class="border-b border-border-subtle px-3 py-2 text-left font-semibold text-text-primary">${renderInline(c.trim())}</th>`).join('') + '</tr></thead>';
    html += '<tbody>' + rows.map((r) => '<tr>' + r.map((c) => `<td class="border-b border-border-subtle px-3 py-2">${renderInline(c.trim())}</td>`).join('') + '</tr>').join('') + '</tbody>';
    html += '</table></div>';
    tableRows = [];
  };

  const closeList = () => {
    if (inList) { html += '</ul>'; inList = false; }
    if (inOrderedList) { html += '</ol>'; inOrderedList = false; }
  };

  for (const raw of lines) {
    const line = raw;
    const tableMatch = line.match(/^\|(.+)\|$/);
    if (tableMatch) {
      const cells = tableMatch[1].split('|');
      if (cells.every((c) => /^\s*:?-+:?\s*$/.test(c))) continue; // separator row
      tableRows.push(cells);
      continue;
    }
    flushTable();

    const headingMatch = line.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      closeList();
      const level = headingMatch[1].length;
      const sizes = ['text-xl', 'text-lg', 'text-base'];
      html += `<h${level + 1} class="${sizes[level - 1]} font-semibold text-text-primary mt-4 mb-2">${renderInline(headingMatch[2])}</h${level + 1}>`;
      continue;
    }

    if (/^>\s?/.test(line)) {
      closeList();
      html += `<blockquote class="my-3 border-l-2 border-accent-600 bg-surface-2/50 px-4 py-2 rounded-r-lg text-text-secondary italic">${renderInline(line.replace(/^>\s?/, ''))}</blockquote>`;
      continue;
    }

    if (/^---+\s*$/.test(line)) {
      closeList();
      html += '<hr class="my-4 border-border-subtle" />';
      continue;
    }

    const ulMatch = line.match(/^[-*]\s+(.*)$/);
    if (ulMatch) {
      if (inOrderedList) { html += '</ol>'; inOrderedList = false; }
      if (!inList) { html += '<ul class="my-2 list-disc space-y-1 pl-6">'; inList = true; }
      html += `<li>${renderInline(ulMatch[1])}</li>`;
      continue;
    }

    const olMatch = line.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      if (inList) { html += '</ul>'; inList = false; }
      if (!inOrderedList) { html += '<ol class="my-2 list-decimal space-y-1 pl-6">'; inOrderedList = true; }
      html += `<li>${renderInline(olMatch[1])}</li>`;
      continue;
    }

    closeList();
    if (line.trim() === '') continue;
    html += `<p class="my-2 leading-[1.7]">${renderInline(line)}</p>`;
  }

  flushTable();
  closeList();
  return html;
};
