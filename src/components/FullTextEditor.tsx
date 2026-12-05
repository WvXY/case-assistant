import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/src/components/ui/dialog';
import { Textarea } from '@/src/components/ui/textarea';
import { Save, X, Mail, Pencil } from 'lucide-react';

interface FullTextEditorProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  initialValue: string;
  onSave: (value: string) => void;
  readOnly?: boolean;
  icon?: 'mail' | 'pencil';
}

/**
 * FullTextEditor component provides a resizable modal dialog for editing
 * large blocks of text, such as the AI reply or user draft.
 */
export function FullTextEditor({ 
  isOpen, 
  onClose, 
  title, 
  initialValue, 
  onSave, 
  readOnly = false,
  icon
}: FullTextEditorProps) {
  const [value, setValue] = useState(initialValue);
  const [size, setSize] = useState({ width: 800, height: 600 });
  const isDragging = React.useRef(false);

  useEffect(() => {
    if (isOpen) {
      setValue(initialValue);
    }
  }, [isOpen, initialValue]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      setSize(prev => ({
        width: Math.max(300, Math.min(prev.width + e.movementX * 2, window.innerWidth * 0.95)),
        height: Math.max(200, Math.min(prev.height + e.movementY * 2, window.innerHeight * 0.95))
      }));
    };

    const handleMouseUp = () => {
      if (isDragging.current) {
        isDragging.current = false;
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    document.body.style.cursor = 'nwse-resize';
    document.body.style.userSelect = 'none';
  };

  const handleSave = () => {
    onSave(value);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent 
        showCloseButton={false}
        className="flex flex-col p-0 gap-0 overflow-hidden bg-card border border-border shadow-sm rounded-lg"
        style={{ width: `${size.width}px`, height: `${size.height}px`, maxWidth: '95vw', maxHeight: '95vh' }}
      >
        <DialogHeader className="px-4 py-3 border-b border-border flex flex-row items-center justify-between space-y-0 bg-muted dark:bg-zinc-950">
          <div className="flex items-center gap-2">
            <DialogTitle className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              {icon === 'mail' && <Mail className="w-3.5 h-3.5 text-foreground" />}
              {icon === 'pencil' && <Pencil className="w-3.5 h-3.5 text-foreground" />}
              <span>{title}</span>
            </DialogTitle>
          </div>
          <button 
            onClick={onClose} 
            className="h-6 w-6 rounded-lg border border-border bg-white dark:bg-zinc-800 hover:bg-danger hover:text-white text-foreground flex items-center justify-center transition-colors cursor-pointer shadow-xs"
            title="Close"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </DialogHeader>
        
        <div className="rounded-lg flex-1 min-h-0 p-4 relative bg-card">
          <Textarea 
            value={value}
            onChange={(e) => setValue(e.target.value)}
            readOnly={readOnly}
            placeholder="Type your content here..."
            className="w-full h-full resize-none border-0 focus-visible:ring-0 bg-transparent text-sm leading-relaxed font-sans p-0 text-foreground dark:text-zinc-100 placeholder:text-zinc-400"
          />
        </div>

        {!readOnly && (
          <DialogFooter className="px-4 py-3 m-0 border-t border-border bg-muted dark:bg-zinc-950 shrink-0">
            <div className="flex items-center justify-between w-full">
              <div className="text-xs text-muted-foreground font-mono">
                {value.length.toLocaleString()} chars • {value.trim() ? value.trim().split(/\s+/).length : 0} words
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={onClose} 
                  className="h-8 px-3 text-xs font-medium rounded-lg border border-border bg-card text-foreground hover:bg-accent shadow-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleSave} 
                  className="h-8 px-4 text-xs font-medium rounded-lg border border-border bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
              </div>
            </div>
          </DialogFooter>
        )}
        
        {/* Resize Handle */}
        <div 
          className="absolute bottom-0 right-0 w-6 h-6 cursor-nwse-resize flex items-end justify-end p-1.5 opacity-50 hover:opacity-100 transition-opacity"
          onMouseDown={handleMouseDown}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M9 1L1 9M9 5L5 9M9 9H9.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </div>
      </DialogContent>
    </Dialog>
  );
}
