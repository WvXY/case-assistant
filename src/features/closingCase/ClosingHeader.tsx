import type { ReactNode } from 'react';
import type { ClosingType } from '@/src/lib/gemini';
import { PageHeader } from '@/src/components/PageHeader';
import { Segmented } from '@/src/components/ui/segmented';
import type { SampleKind } from './data';

interface ClosingHeaderProps {
  closingType: ClosingType;
  setClosingType: (type: ClosingType) => void;
  onLoadSample: (kind: SampleKind) => void;
  /** The language control. */
  languageControl: ReactNode;
}

export function ClosingHeader({ closingType, setClosingType, onLoadSample, languageControl }: ClosingHeaderProps) {
  return (
    <PageHeader title="Closing Case" description="Turn case history into a closing email and an internal note.">
      <select
        value=""
        onChange={(e) => e.target.value && onLoadSample(e.target.value as SampleKind)}
        aria-label="Try a sample"
        className="h-8 px-2 rounded-lg border border-border bg-card text-xs font-medium cursor-pointer"
      >
        <option value="">Try a sample…</option>
        <option value="NORMAL_EN">Resolved, English</option>
        <option value="NORMAL_JP">Resolved, Japanese customer</option>
        <option value="GHOST">No response</option>
      </select>
      {languageControl}
      <Segmented
        aria-label="Closing reason"
        value={closingType}
        onChange={setClosingType}
        options={[
          { value: 'NORMAL', label: 'Resolved' },
          { value: 'GHOST', label: 'No response' },
        ]}
      />
    </PageHeader>
  );
}
