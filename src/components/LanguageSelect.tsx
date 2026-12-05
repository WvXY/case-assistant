import { Languages } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/src/components/ui/select';
import type { LanguageType } from '@/src/types';

const LANGUAGES: { value: LanguageType; label: string }[] = [
  { value: 'AUTO', label: 'Auto-detect' },
  { value: 'EN', label: 'English' },
  { value: 'TC', label: '繁體中文' },
  { value: 'SC', label: '简体中文' },
  { value: 'JP', label: '日本語' },
  { value: 'KR', label: '한국어' },
];

interface LanguageSelectProps {
  value: LanguageType;
  onChange: (value: LanguageType) => void;
}

/** Reply language picker. */
export function LanguageSelect({ value, onChange }: LanguageSelectProps) {
  return (
    <Select items={LANGUAGES} value={value} onValueChange={(v) => onChange(v as LanguageType)}>
      <SelectTrigger aria-label="Reply language" className="h-8 w-auto min-w-32 bg-card text-xs shrink-0">
        <Languages className="text-muted-foreground" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {LANGUAGES.map((l) => (
          <SelectItem key={l.value} value={l.value} className="text-xs">
            {l.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
