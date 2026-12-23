import React, { useRef, useEffect, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import { Link2, Bold, Code, ExternalLink, X, Check } from 'lucide-react';
import { cleanEmailMarkdown } from '@/shared/textFormat';

export interface RichChatInputRef {
  focus: () => void;
  clear: () => void;
  insertText: (text: string) => void;
  getMarkdown: () => string;
}

interface RichChatInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  minHeight?: string;
  maxHeight?: string;
  onKeyDown?: (e: React.KeyboardEvent<HTMLDivElement>) => void;
  themeColor?: 'red' | 'blue';
  fontFamily?: 'sans' | 'mono';
  border?: boolean;
}

/**
 * Converts HTML with <a>, <b>, <code> to clean Markdown format
 */
export function htmlToMarkdown(html: string): string {
  if (!html) return '';
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  function parseNode(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent || '';
    }
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      const tagName = el.tagName.toLowerCase();

      const childrenText = Array.from(el.childNodes).map(parseNode).join('');

      if (tagName === 'a') {
        const href = el.getAttribute('href') || '';
        const text = childrenText.trim() || href;
        if (!href) return text;
        return `[${text}](${href})`;
      }
      if (tagName === 'b' || tagName === 'strong') {
        return childrenText ? `**${childrenText}**` : '';
      }
      if (tagName === 'code') {
        return childrenText ? `\`${childrenText}\`` : '';
      }
      if (tagName === 'br') {
        return '\n';
      }
      if (tagName === 'div' || tagName === 'p') {
        return childrenText ? `${childrenText}\n` : '\n';
      }
      if (tagName === 'li') {
        return `• ${childrenText}\n`;
      }
      return childrenText;
    }
    return '';
  }

  return parseNode(doc.body).replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Converts Markdown with [text](url), **bold**, `code` to safe HTML for editing
 */
export function markdownToHtml(md: string): string {
  if (!md) return '';
  
  // Escape HTML characters first
  let html = md
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Convert markdown links [text](url) to styled anchor tags
  html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (match, text, url) => {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="rich-link text-brand  font-medium underline cursor-pointer decoration-2 underline-offset-2">${text}</a>`;
  });

  // Convert raw URLs (not inside an existing <a>) to links
  html = html.replace(/(^|[^">])(https?:\/\/[^\s<]+)/g, (match, prefix, url) => {
    return `${prefix}<a href="${url}" target="_blank" rel="noopener noreferrer" class="rich-link text-brand  font-medium underline cursor-pointer decoration-2 underline-offset-2">${url}</a>`;
  });

  // Convert bold **text**
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  // Convert inline code `text`
  html = html.replace(/`([^`]+)`/g, '<code class="bg-foreground/10 dark:bg-white/15 px-1 py-0.5 rounded font-mono text-xs">$1</code>');

  // Convert newlines to <br>
  html = html.replace(/\n/g, '<br>');

  return html;
}

export const RichChatInput = forwardRef<RichChatInputRef, RichChatInputProps>(({
  value,
  onChange,
  placeholder = "Type or paste message with links...",
  className = "",
  minHeight = "96px",
  maxHeight = "180px",
  onKeyDown,
  themeColor = 'red',
  fontFamily = 'sans',
  border = false
}, ref) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isEmpty, setIsEmpty] = useState(!value);

  // Link dialog modal state
  const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const savedSelectionRef = useRef<Range | null>(null);

  // Hovered link preview state
  const [hoveredLink, setHoveredLink] = useState<{ url: string; text: string; top: number; left: number } | null>(null);

  // Sync internal HTML with external value when value changes outside (e.g. paste button, choice insertion, clearing)
  useEffect(() => {
    if (!editorRef.current) return;
    const currentMd = htmlToMarkdown(editorRef.current.innerHTML);
    if (value !== currentMd) {
      editorRef.current.innerHTML = markdownToHtml(value);
      setIsEmpty(!value.trim());
    }
  }, [value]);

  // Expose ref methods
  useImperativeHandle(ref, () => ({
    focus: () => {
      editorRef.current?.focus();
    },
    clear: () => {
      if (editorRef.current) {
        editorRef.current.innerHTML = '';
        setIsEmpty(true);
        onChange('');
      }
    },
    insertText: (text: string) => {
      if (editorRef.current) {
        editorRef.current.focus();
        document.execCommand('insertText', false, text);
        handleInput();
      }
    },
    getMarkdown: () => {
      return editorRef.current ? htmlToMarkdown(editorRef.current.innerHTML) : '';
    }
  }));

  // Handle Input event
  const handleInput = useCallback(() => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    const cleanText = editorRef.current.innerText || '';
    const isNowEmpty = !cleanText.trim() && !html.includes('<img') && !html.includes('<a');
    setIsEmpty(isNowEmpty);

    const md = htmlToMarkdown(html);
    onChange(md);
  }, [onChange]);

  // Rich Text Paste Handler: Preserves hyperlinks & rich formatting
  const handlePaste = useCallback((e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();

    const clipboardData = e.clipboardData;
    const htmlData = clipboardData.getData('text/html');
    const textData = clipboardData.getData('text/plain');

    if (htmlData && (htmlData.includes('<a') || htmlData.includes('href='))) {
      // Parse HTML to clean markdown, then convert to styled HTML elements
      const cleanMd = htmlToMarkdown(htmlData);
      const styledHtml = markdownToHtml(cleanMd);
      document.execCommand('insertHTML', false, styledHtml);
    } else if (textData) {
      // Plain text: if it contains URLs, convert them to markdown links
      const urlRegex = /(https?:\/\/[^\s]+)/g;
      if (urlRegex.test(textData)) {
        const linkedHtml = markdownToHtml(textData);
        document.execCommand('insertHTML', false, linkedHtml);
      } else {
        document.execCommand('insertText', false, textData);
      }
    }

    handleInput();
  }, [handleInput]);

  // Save current selection for Link Dialog
  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedSelectionRef.current = sel.getRangeAt(0).cloneRange();
      const selectedText = sel.toString();
      setLinkText(selectedText);
    } else {
      savedSelectionRef.current = null;
      setLinkText('');
    }
  };

  // Open Link Dialog
  const handleOpenLinkDialog = () => {
    saveSelection();
    setLinkUrl('');
    setIsLinkDialogOpen(true);
  };

  // Apply Link from Dialog
  const handleApplyLink = () => {
    let url = linkUrl.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url) && !url.startsWith('mailto:') && !url.startsWith('tel:')) {
      url = `https://${url}`;
    }

    const text = linkText.trim() || url;

    if (editorRef.current) {
      editorRef.current.focus();

      const sel = window.getSelection();
      if (sel && savedSelectionRef.current) {
        sel.removeAllRanges();
        sel.addRange(savedSelectionRef.current);
      }

      const linkHtml = `<a href="${url}" target="_blank" rel="noopener noreferrer" class="rich-link text-brand  font-medium underline cursor-pointer decoration-2 underline-offset-2">${text}</a> `;
      document.execCommand('insertHTML', false, linkHtml);
      handleInput();
    }

    setIsLinkDialogOpen(false);
    setLinkUrl('');
    setLinkText('');
  };

  // Format Bold
  const handleFormatBold = (e: React.MouseEvent) => {
    e.preventDefault();
    document.execCommand('bold', false);
    handleInput();
  };

  // Format Code
  const handleFormatCode = (e: React.MouseEvent) => {
    e.preventDefault();
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const text = sel.toString();
      if (text) {
        document.execCommand('insertHTML', false, `<code class="bg-foreground/10 dark:bg-white/15 px-1 py-0.5 rounded font-mono text-xs">${text}</code>`);
        handleInput();
      }
    }
  };

  // Check for link hovering to show tooltip
  const handleMouseOver = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const anchor = target.closest('a');
    if (anchor && anchor.href) {
      const rect = anchor.getBoundingClientRect();
      const editorRect = editorRef.current?.getBoundingClientRect();
      if (editorRect) {
        setHoveredLink({
          url: anchor.href,
          text: anchor.innerText || anchor.href,
          top: rect.bottom - editorRect.top + 4,
          left: Math.max(8, rect.left - editorRect.left)
        });
      }
    }
  };

  const handleMouseLeave = () => {
    setHoveredLink(null);
  };

  // Keyboard navigation & shortcuts
  const handleInternalKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    // Ctrl+K / Cmd+K = Insert Link
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      handleOpenLinkDialog();
      return;
    }

    // Pass event to parent (for ⌘+Enter to send)
    if (onKeyDown) {
      onKeyDown(e);
    }
  };

  // Inner editor minimum: a little under the box's pixel minimum (box has 10px padding each side).
  // Boxes sized in % (e.g. filling a panel) keep the original 64px so their layout doesn't collapse.
  const editorMinHeight = /^\d+px$/.test(minHeight) ? `${Math.max(parseInt(minHeight, 10) - 20, 20)}px` : '64px';

  return (
    <div className={`relative flex flex-col w-full h-full bg-transparent ${border ? 'border border-input rounded-lg bg-card focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20' : ''} ${className}`}>
      
      {/* Mini Rich Text Toolbar */}
      <div className="flex items-center justify-between px-2 py-1 border-b rounded-t-xl border-border text-[12px] text-muted-foreground select-none shrink-0">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleFormatBold}
            className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-foreground rounded-lg border border-transparent hover:border-border transition-colors"
            title="Bold (Ctrl+B / ⌘+B)"
          >
            <Bold className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={handleOpenLinkDialog}
            className={`rounded-lg p-1 flex items-center gap-1 font-medium text-foreground hover:bg-accent border border-transparent hover:border-border transition-colors ${
              isLinkDialogOpen ? 'bg-highlight text-foreground border-border' : ''
            }`}
            title="Insert Link (Ctrl+K / ⌘+K)"
          >
            <Link2 className="w-3 h-3 text-brand " />
            <span className="text-[12px] ">Link</span>
          </button>
          <button
            type="button"
            onClick={handleFormatCode}
            className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-foreground rounded-lg border border-transparent hover:border-border text-[12px] transition-colors"
            title="Inline Code (`code`)"
          >
            <Code className="w-3 h-3" />
          </button>
        </div>

      </div>

      {/* Editor Content Area */}
      <div 
        className="relative flex-1 p-2.5 overflow-y-auto cursor-text"
        style={{ minHeight, ...(maxHeight && maxHeight !== 'none' ? { maxHeight } : {}) }}
        onClick={() => editorRef.current?.focus()}
        onMouseOver={handleMouseOver}
        onMouseLeave={handleMouseLeave}
      >
        {/* Placeholder */}
        {isEmpty && (
          <div className="absolute top-2.5 left-2.5 text-sm text-muted-foreground pointer-events-none select-none font-sans leading-relaxed">
            {placeholder}
          </div>
        )}

        {/* Contenteditable DIV */}
        <div
          style={{ minHeight: editorMinHeight }}
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={handleInput}
          onPaste={handlePaste}
          onKeyDown={handleInternalKeyDown}
          className={`w-full h-full outline-none text-sm ${fontFamily === 'mono' ? 'font-mono' : 'font-sans'} leading-relaxed text-foreground dark:text-zinc-100 whitespace-pre-wrap break-words`}
        />

        {/* Hovered Link Tooltip */}
        {hoveredLink && (
          <div 
            className="rounded-lg absolute z-30 p-1.5 bg-primary text-primary-foreground text-[12px] border border-border shadow-sm flex items-center gap-2 max-w-xs animate-in fade-in duration-100"
            style={{ top: hoveredLink.top, left: hoveredLink.left }}
          >
            <span className="truncate max-w-[200px] text-zinc-300">
              {hoveredLink.url}
            </span>
            <a
              href={hoveredLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-500 hover:underline font-medium flex items-center gap-0.5 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <span>Open</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
        )}
      </div>

      {/* Inline Link Insertion Modal / Dialog */}
      {isLinkDialogOpen && (
        <div className="rounded-xl absolute inset-x-2 bottom-2 z-40 p-2.5 bg-card border border-border shadow-sm space-y-2 animate-in fade-in duration-150">
          <div className="flex items-center justify-between text-xs font-semibold text-foreground border-b border-border pb-1">
            <span className="flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-brand" />
              <span>Insert Hyperlink</span>
            </span>
            <button
              type="button"
              onClick={() => setIsLinkDialogOpen(false)}
              className="text-muted-foreground hover:text-foreground dark:hover:text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="space-y-1">
              <label className="text-[12px] font-medium text-muted-foreground">
                Display Text:
              </label>
              <input
                type="text"
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
                placeholder="e.g. Product Documentation"
                className="rounded-lg w-full h-8 px-2 text-xs border border-border bg-white dark:bg-zinc-950 font-sans"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[12px] font-medium text-muted-foreground">
                Link URL (href):
              </label>
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleApplyLink();
                  }
                }}
                placeholder="https://docs.example.com/..."
                className="rounded-lg w-full h-8 px-2 text-xs border border-border bg-white dark:bg-zinc-950 font-mono text-brand "
                autoFocus
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setIsLinkDialogOpen(false)}
              className="rounded-lg h-7 px-2.5 text-[12px] font-medium border border-border bg-white dark:bg-zinc-800 text-foreground hover:bg-accent cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApplyLink}
              disabled={!linkUrl.trim()}
              className="rounded-lg h-7 px-3 text-[12px] font-semibold border border-border bg-brand text-primary-foreground hover:bg-brand-hover flex items-center gap-1 cursor-pointer disabled:opacity-40 shadow-xs"
            >
              <Check className="w-3 h-3" />
              <span>Apply Link</span>
            </button>
          </div>
        </div>
      )}

    </div>
  );
});

RichChatInput.displayName = 'RichChatInput';

/**
 * Renders output text as strict plain text with URLs expanded in the format:
 * [1] URL NAME(if exist)
 * https://xxx
 * and raw URLs clickable directly without masking their full destination text.
 */
export function renderTextWithLinks(text: string): React.ReactNode {
  if (!text) return null;

  // Clean markdown and expand links into plain-text format
  const plainText = cleanEmailMarkdown(text);

  const regex = /(https?:\/\/[^\s<)]+)/g;
  const parts = plainText.split(regex);

  return parts.map((part, index) => {
    if (!part) return null;

    if (/^https?:\/\/[^\s<)]+$/.test(part)) {
      return (
        <a
          key={index}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-brand  font-mono underline decoration-2 underline-offset-2 hover:opacity-80 inline-flex items-center gap-0.5 break-all"
          title={part}
        >
          <span>{part}</span>
          <ExternalLink className="w-2.5 h-2.5 inline shrink-0" />
        </a>
      );
    }

    return <span key={index}>{part}</span>;
  });
}

