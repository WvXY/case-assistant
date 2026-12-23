export type AssessmentTab = 'client' | 'scores';
export type ResizerKey = 'style' | 'assessment' | 'comparison';

export interface ResizerProps {
  active: boolean;
  breakpoint: 'md' | 'xl';
  title: string;
  onMouseDown: (e: React.MouseEvent) => void;
  onDoubleClick: () => void;
}
