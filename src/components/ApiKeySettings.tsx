import { useEffect, useState } from 'react';
import { KeyRound, Eye, EyeOff, CheckCircle2, AlertTriangle, Loader2, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { getApiKey, setApiKey, maskApiKey, verifyApiKey, fetchServerKeyStatus, onApiKeyChange } from '@/src/lib/apiKey';

/** Lets the user enter a Gemini API key that is stored only in this browser. */
export function ApiKeySettings({ compact = false }: { compact?: boolean }) {
  const [savedKey, setSavedKey] = useState(getApiKey);
  const [draft, setDraft] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [serverHasKey, setServerHasKey] = useState<boolean | null>(null);

  useEffect(() => {
    fetchServerKeyStatus().then(setServerHasKey);
    return onApiKeyChange(() => setSavedKey(getApiKey()));
  }, []);

  const handleSave = async () => {
    const key = draft.trim();
    if (!key) return;
    setIsTesting(true);
    const result = await verifyApiKey(key);
    setIsTesting(false);
    if (!result.ok) {
      toast.error('That API key did not work', { description: result.error });
      return;
    }
    if (!setApiKey(key)) {
      toast.error('Could not save the API key. Check your browser storage.');
      return;
    }
    setDraft('');
    setShowKey(false);
    toast.success('Gemini API key saved in this browser');
  };

  const handleTest = async () => {
    setIsTesting(true);
    const result = await verifyApiKey();
    setIsTesting(false);
    if (result.ok) toast.success('API key is working');
    else toast.error('API key check failed', { description: result.error });
  };

  const handleRemove = () => {
    if (!setApiKey('')) {
      toast.error('Could not remove the API key. Check your browser storage.');
      return;
    }
    toast.info('API key removed from this browser');
  };

  const status = savedKey
    ? { ok: true, text: `Using your key (${maskApiKey(savedKey)})` }
    : serverHasKey
      ? { ok: true, text: 'Using the server key (GEMINI_API_KEY)' }
      : { ok: false, text: serverHasKey === null ? 'Checking…' : 'Add an API key to use the AI features' };

  const btn = 'h-8 px-3 text-xs font-medium rounded-lg border border-border cursor-pointer flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed';

  return (
    <div data-tour="api-key" className="space-y-2">
      <div className="flex items-center gap-2 border-b border-border pb-1.5">
        <KeyRound className="w-3.5 h-3.5 text-brand" />
        <h3 className="text-xs font-semibold text-foreground">
          Gemini API Key
        </h3>
      </div>

      <div
        className={`rounded-lg flex items-center gap-2 p-2 border text-xs font-medium ${
          status.ok
            ? 'border-border bg-muted text-foreground dark:bg-zinc-800 dark:text-white dark:border-border'
            : 'border-danger bg-red-50 text-red-800 dark:bg-red-950/20 dark:text-red-400'
        }`}
      >
        {status.ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
        <span className="truncate">{status.text}</span>
      </div>

      <div className="flex gap-1.5">
        <div className="relative flex-1">
          <input
            type={showKey ? 'text' : 'password'}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSave(); }}
            placeholder={savedKey ? 'Enter a new key to replace it' : 'Paste your Gemini API key'}
            autoComplete="off"
            spellCheck={false}
            aria-label="Gemini API key"
            className="w-full h-8 pl-2 pr-8 text-xs font-mono bg-white dark:bg-zinc-950 text-foreground border border-border rounded-lg focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowKey(v => !v)}
            aria-label={showKey ? 'Hide key' : 'Show key'}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground dark:hover:text-white cursor-pointer"
          >
            {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </button>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={!draft.trim() || isTesting}
          className={`${btn} bg-primary text-primary-foreground`}
        >
          {isTesting && draft ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
          <span>Save</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={handleTest}
          disabled={isTesting || (!savedKey && !serverHasKey)}
          className={`${btn} bg-card text-foreground`}
        >
          {isTesting && !draft ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
          <span>Test</span>
        </button>
        {savedKey && (
          <button
            type="button"
            onClick={handleRemove}
            className={`${btn} border-danger text-brand bg-card hover:bg-danger hover:text-white`}
          >
            Remove
          </button>
        )}
        <a
          href="https://aistudio.google.com/apikey"
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto text-[12px] font-medium text-brand hover:underline flex items-center gap-1"
        >
          <span>Get a key</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {!compact && (
        <p className="text-xs text-muted-foreground leading-relaxed">
          Stored only in this browser and sent to this app's server with each AI request. It is not saved on the server.
          {serverHasKey && <> If left empty, the server's <code className="font-mono">GEMINI_API_KEY</code> is used.</>}
        </p>
      )}
    </div>
  );
}
