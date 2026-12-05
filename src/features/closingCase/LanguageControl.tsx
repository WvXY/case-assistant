import { Languages } from 'lucide-react';
import type { ClosingLanguageCode, ClosingLanguageOption } from '@/src/lib/gemini';
import { CLOSING_LANGUAGES, LANGUAGE_META } from './data';

interface LanguageControlProps {
  customerLanguage: ClosingLanguageOption;
  /** Language detected automatically (by the model if generated, else locally). */
  autoDetectedLanguage: ClosingLanguageCode;
  onSelect: (option: ClosingLanguageOption) => void;
}

/** Customer language: auto-detected, or a manual choice. */
export function LanguageControl({ customerLanguage, autoDetectedLanguage, onSelect }: LanguageControlProps) {
  return (
    <label className="h-8 pl-2.5 pr-1 rounded-lg border border-border bg-card flex items-center gap-1.5 text-xs font-medium">
      <Languages className="size-4 text-muted-foreground" />
      <select
        value={customerLanguage}
        onChange={(e) => onSelect(e.target.value as ClosingLanguageOption)}
        aria-label="Customer language"
        className="h-full bg-card cursor-pointer outline-none"
      >
        <option value="AUTO">Auto-detect ({LANGUAGE_META[autoDetectedLanguage].short})</option>
        {CLOSING_LANGUAGES.map((code) => (
          <option key={code} value={code}>
            {LANGUAGE_META[code].label}
          </option>
        ))}
      </select>
    </label>
  );
}
