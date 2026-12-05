export type AssessmentTab = 'client' | 'scores';
/** After a rewrite: side-by-side comparison, or back to the editor. */
export type ViewMode = 'split' | 'editor';
export type ResizerKey = 'style' | 'assessment' | 'comparison';

export interface ResizerProps {
  active: boolean;
  breakpoint: 'md' | 'xl';
  title: string;
  onMouseDown: (e: React.MouseEvent) => void;
  onDoubleClick: () => void;
}
