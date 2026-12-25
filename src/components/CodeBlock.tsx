import { memo, useEffect, useRef, useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Check, Copy } from 'lucide-react';
import type { Language } from '../lib/types';

interface CodeBlockProps {
  language?: string;
  code: string;
  uiLanguage?: Language;
  streaming?: boolean;
}

export const CodeBlock = memo(function CodeBlock({
  language,
  code,
  uiLanguage = 'id',
  streaming = false,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    },
    []
  );

  const normalizedLang = (language || 'text').toLowerCase().trim();
  const displayLang =
    normalizedLang === 'js'
      ? 'javascript'
      : normalizedLang === 'ts'
      ? 'typescript'
      : normalizedLang === 'py'
      ? 'python'
      : normalizedLang === 'sh' || normalizedLang === 'shell'
      ? 'bash'
      : normalizedLang;

  function handleCopy() {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="my-3.5 overflow-hidden rounded-2xl border border-[#143025] bg-[#0B1B15] shadow-[0_8px_22px_-14px_rgba(3,27,19,0.55)]">
      <div className="flex h-9 items-center justify-between border-b border-white/10 bg-[#07140F] px-3.5">
        <span className="font-mono text-[11px] font-medium tracking-wide text-emerald-100/70 lowercase">
          {displayLang}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={uiLanguage === 'en' ? 'Copy code' : 'Salin kode'}
          className="inline-flex h-6 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-emerald-100/80 transition-colors hover:bg-white/10 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-300" />
              <span>{uiLanguage === 'en' ? 'Copied' : 'Tersalin'}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>{uiLanguage === 'en' ? 'Copy' : 'Salin'}</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto">
        {streaming ? (
          <pre
            className="m-0 overflow-x-auto p-[0.95rem_1rem] text-[0.82rem] leading-[1.62] text-[#abb2bf]"
            style={{
              fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
            }}
          >
            <code
              className="bg-transparent"
              style={{
                fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
              }}
            >
              {code}
            </code>
          </pre>
        ) : (
          <SyntaxHighlighter
            language={displayLang}
            style={oneDark}
            PreTag="div"
            customStyle={{
              margin: 0,
              padding: '0.95rem 1rem',
              background: 'transparent',
              fontSize: '0.82rem',
              lineHeight: 1.62,
              fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
            }}
            codeTagProps={{
              style: {
                fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
                background: 'transparent',
              },
            }}
          >
            {code}
          </SyntaxHighlighter>
        )}
      </div>
    </div>
  );
});
