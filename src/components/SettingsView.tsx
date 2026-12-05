import { ProductsSettings } from '@/src/components/ProductsSettings';
import { MODEL_OPTIONS, resolveModel } from '@/src/lib/models';
import { ApiKeySettings } from '@/src/components/ApiKeySettings';
import { resetLocalData } from '@/src/lib/localData';
import { teamNameOf } from '@/src/lib/customization';
import { CustomizeSettings } from '@/src/components/CustomizeSettings';
import { useState } from 'react';
import { AlertTriangle, Check, Laptop, Moon, Sun } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { PageHeader } from '@/src/components/PageHeader';
import { Segmented } from '@/src/components/ui/segmented';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select";
import { UserSettings, LanguageType } from '@/src/types';

interface SettingsViewProps {
  userSettings: UserSettings;
  setUserSettings: (settings: UserSettings) => void;
  onSave: (settings: UserSettings) => void;
  setActiveModule?: (module: 'quickReply' | 'chatSupport' | 'draftRewriter' | 'settings') => void;
  isDarkMode?: boolean;
  setIsDarkMode?: (isDark: boolean) => void;
  initialTab?: SettingsTab;
}

export type SettingsTab = 'signatures' | 'products' | 'customize' | 'appearance' | 'preferences' | 'data';

export function SettingsView({
  userSettings,
  setUserSettings,
  onSave,
  setActiveModule,
  isDarkMode,
  setIsDarkMode,
  initialTab = 'signatures'
}: SettingsViewProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [previewLang, setPreviewLang] = useState<LanguageType>('EN');


  const handleSave = () => {
    onSave(userSettings);
  };

  const TEAM_NAME = teamNameOf(userSettings);
  const getPreviewSignature = (lang: LanguageType) => {
    const customName = userSettings.names?.[lang]?.trim() || userSettings.names?.['EN']?.trim() || 'Support Engineer';
    switch (lang) {
      case 'JP':
        return `以上、よろしくお願いいたします。\n${TEAM_NAME}\n担当: ${customName}`;
      case 'TC':
        return `祝 順利，\n${TEAM_NAME}\n工程師: ${customName}`;
      case 'SC':
        return `祝 顺遂，\n${TEAM_NAME}\n工程师: ${customName}`;
      case 'KR':
        return `감사합니다.\n${TEAM_NAME}\n담당 엔지니어: ${customName}`;
      case 'EN':
      default:
        return `Best regards,\n${TEAM_NAME}\n${customName}`;
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 min-w-0 max-w-5xl mx-auto w-full">
      <PageHeader title="Settings" description="Saved in this browser only.">
        <Button size="lg" onClick={handleSave}>
          Save changes
        </Button>
      </PageHeader>

      <Segmented
        aria-label="Settings section"
        className="self-start mb-3 shrink-0"
        value={activeTab}
        onChange={(tab) => setActiveTab(tab)}
        options={[
          { value: 'signatures', label: 'Signatures' },
          { value: 'products', label: 'Products' },
          { value: 'customize', label: 'Customize' },
          { value: 'appearance', label: 'Appearance' },
          { value: 'preferences', label: 'AI & Defaults' },
          { value: 'data', label: 'Data' },
        ]}
      />

      <div className="flex-1 min-h-0 overflow-y-auto space-y-4 pb-6">

        {/* PRODUCTS */}
        {activeTab === 'products' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
            <div className="lg:col-span-8 bg-card border border-border rounded-xl p-3.5 sm:p-4 shadow-sm">
              <ProductsSettings userSettings={userSettings} setUserSettings={setUserSettings} />
            </div>
          </div>
        )}

        {/* CUSTOMIZE: team name, timezone, templates, preset lists */}
        {activeTab === 'customize' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
            <div className="lg:col-span-8 bg-card border border-border rounded-xl p-3.5 sm:p-4 shadow-sm">
              <CustomizeSettings userSettings={userSettings} setUserSettings={setUserSettings} />
            </div>
          </div>
        )}

        {/* TAB 1: LOCALIZED SIGNATURES */}
        {activeTab === 'signatures' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
            {/* Left: Input Names Grid */}
            <div className="lg:col-span-7 bg-card border border-border rounded-xl p-3.5 sm:p-4 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium">
                    Your name in each language
                  </h3>
                </div>
              </div>

              <p className="text-xs text-muted-foreground font-sans leading-relaxed">
                If a language is blank, your English name is used, then the team name.
              </p>

              <div className="space-y-3 pt-1">
                {[
                  { code: 'EN', label: 'English', placeholder: 'e.g. Alex Morgan' },
                  { code: 'TC', label: '繁體中文 (Traditional)', placeholder: 'e.g. 莫亞歷' },
                  { code: 'SC', label: '简体中文 (Simplified)', placeholder: 'e.g. 莫亚历' },
                  { code: 'JP', label: '日本語 (Japanese)', placeholder: 'e.g. アレックス・モーガン' },
                  { code: 'KR', label: '한국어 (Korean)', placeholder: 'e.g. 알렉스 모건' },
                ].map(({ code, label, placeholder }) => {
                  const langKey = code as LanguageType;
                  return (
                    <div key={code} className="space-y-1.5">
                      <Label htmlFor={`signature-${code}`} className="text-xs font-medium">
                        {label}
                      </Label>
                      <Input
                        id={`signature-${code}`}
                        value={userSettings.names?.[langKey] || ''}
                        onFocus={() => setPreviewLang(langKey)}
                        onChange={(e) => setUserSettings({
                          ...userSettings,
                          names: { ...(userSettings.names || {}), [langKey]: e.target.value }
                        })}
                        placeholder={placeholder}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Live Signature Preview */}
            <div className="lg:col-span-5 bg-card border border-border rounded-xl p-3.5 sm:p-4 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium">
                    Preview
                  </h3>
                </div>
                <span className="rounded-md text-[12px] font-medium px-1.5 py-0.5 bg-background dark:bg-zinc-800 border border-border">
                  {previewLang}
                </span>
              </div>

              <div className="p-4 bg-muted dark:bg-zinc-950 border border-border rounded-lg text-sm leading-relaxed whitespace-pre-wrap">
                {getPreviewSignature(previewLang)}
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">Added to replies in the customer's language.</p>
            </div>
          </div>
        )}

        {/* TAB 2: APPEARANCE & THEME */}
        {activeTab === 'appearance' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
            {/* Color Palette */}
            <div className="lg:col-span-7 bg-card border border-border rounded-xl p-3.5 sm:p-4 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium">
                    Accent color
                  </h3>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { id: 'indigo', name: 'Indigo', bg: 'bg-indigo-500', border: 'border-indigo-500', desc: 'Default accent' },
                  { id: 'blue', name: 'Ocean', bg: 'bg-blue-500', border: 'border-blue-500', desc: 'Calm blue' },
                  { id: 'emerald', name: 'Emerald', bg: 'bg-emerald-500', border: 'border-emerald-500', desc: 'Fresh green' },
                  { id: 'amber', name: 'Amber', bg: 'bg-amber-500', border: 'border-amber-500', desc: 'Warm orange' },
                  { id: 'rose', name: 'Rose', bg: 'bg-rose-500', border: 'border-rose-500', desc: 'Bold pink-red' },
                  { id: 'zinc', name: 'Graphite', bg: 'bg-zinc-700', border: 'border-zinc-700', desc: 'Monochrome' },
                ].map((theme) => {
                  const isSelected = (userSettings.themeColor || 'indigo') === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setUserSettings({ ...userSettings, themeColor: theme.id as any })}
                      className={`p-3 rounded-xl border text-left flex flex-col justify-between h-24 transition-all cursor-pointer ${
                        isSelected
                          ? 'border-brand bg-brand-soft'
                          : 'bg-card border-border hover:bg-muted shadow-xs'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`rounded-lg w-5 h-5 border border-border ${theme.bg} shadow-xs`} />
                        {isSelected && <Check className="size-4 text-brand" />}
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-foreground block truncate">
                          {theme.name}
                        </span>
                        <span className="text-[12px] text-muted-foreground ">
                          {theme.desc}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Layout Mode */}
              <div className="pt-4 border-t border-border space-y-3">
                <div className="flex items-center gap-2">
                  <Label className="text-xs font-semibold text-foreground">
                    Spacing
                  </Label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setUserSettings({ ...userSettings, layoutMode: 'compact' })}
                    className={`p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition-all ${
                      (userSettings.layoutMode || 'compact') === 'compact'
                        ? 'border-brand bg-brand-soft'
                        : 'bg-muted dark:bg-zinc-900 border-border hover:bg-white'
                    }`}
                  >
                    <Laptop className="w-4 h-4 text-foreground" />
                    <div>
                      <span className="text-xs font-semibold block text-foreground">
                        Compact
                      </span>
                      <span className="text-[12px] text-muted-foreground">
                        Fits more on screen
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setUserSettings({ ...userSettings, layoutMode: 'comfortable' })}
                    className={`p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer transition-all ${
                      userSettings.layoutMode === 'comfortable'
                        ? 'border-brand bg-brand-soft'
                        : 'bg-muted dark:bg-zinc-900 border-border hover:bg-white'
                    }`}
                  >
                    <Laptop className="w-4 h-4 text-foreground opacity-60" />
                    <div>
                      <span className="text-xs font-semibold block text-foreground">
                        Comfortable
                      </span>
                      <span className="text-[12px] text-muted-foreground">
                        More space around panels
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Theme Switcher & Visual Preview */}
            <div className="lg:col-span-5 bg-card border border-border rounded-xl p-3.5 sm:p-4 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-medium">
                    Theme
                  </h3>
                </div>
              </div>

              {setIsDarkMode && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setIsDarkMode(false)}
                    className={`p-3 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition-all ${
                      !isDarkMode
                        ? 'border-brand bg-brand-soft'
                        : 'bg-card border-border'
                    }`}
                  >
                    <Sun className="w-4 h-4 text-muted-foreground" />
                    <span className="text-xs font-semibold text-foreground">
                      Light
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsDarkMode(true)}
                    className={`p-3 rounded-xl border text-left flex items-center gap-2 cursor-pointer transition-all ${
                      isDarkMode
                        ? 'border-brand bg-brand-soft'
                        : 'bg-card border-border'
                    }`}
                  >
                    <Moon className="w-4 h-4 text-muted-foreground" />
                    <span className="text-xs font-semibold text-foreground">
                      Dark
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: PREFERENCES & AI DEFAULTS */}
        {activeTab === 'preferences' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
            <div className="lg:col-span-7 bg-card border border-border rounded-xl p-3.5 sm:p-4 shadow-sm space-y-5">
              
              <ApiKeySettings />

              {/* Target Translation Language */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 border-b border-border pb-1.5">
                  <h3 className="text-sm font-medium">
                    Translation language
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground">
                  Customer emails in Quick Reply are translated into this language.
                </p>
                <Select 
                  value={userSettings.targetTranslationLanguage || 'EN'} 
                  onValueChange={(v) => setUserSettings({ ...userSettings, targetTranslationLanguage: v as LanguageType })}
                >
                  <SelectTrigger className="h-8 text-xs rounded-lg border border-border bg-white dark:bg-zinc-800 font-medium">
                    <SelectValue placeholder="Select target language" />
                  </SelectTrigger>
                  <SelectContent className="rounded-lg border border-border font-medium">
                    <SelectItem value="EN">English</SelectItem>
                    <SelectItem value="JP">日本語</SelectItem>
                    <SelectItem value="TC">繁體中文</SelectItem>
                    <SelectItem value="SC">简体中文</SelectItem>
                    <SelectItem value="KR">한국어</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Default AI Model */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center gap-2 border-b border-border pb-1.5">
                  <h3 className="text-sm font-medium">
                    Gemini model
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground">
                  Used by every tool.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {MODEL_OPTIONS.map((option) => {
                    const isActive = resolveModel(userSettings.defaultModel) === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setUserSettings({ ...userSettings, defaultModel: option.id })}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                          isActive
                            ? 'border-brand bg-brand-soft'
                            : 'bg-muted dark:bg-zinc-900 border-border'
                        }`}
                      >
                        <span className="text-xs font-semibold block text-foreground">
                          {option.label}
                        </span>
                        <span className="text-[12px] text-muted-foreground ">{option.description}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

          </div>
        )}

        {/* TAB 4: LOCAL DATA */}
        {activeTab === 'data' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
            <div className="lg:col-span-7 bg-card border border-border rounded-xl p-3.5 sm:p-4 shadow-sm space-y-5">
              <div className="space-y-3">
                <div className="flex items-center gap-2 border-b border-border pb-1.5">
                  <h3 className="text-sm font-medium">
                    Where your data is stored
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground font-sans leading-relaxed">
                  Your settings, customizations, Gemini API key, products, escalation templates, and history are stored only in this browser (localStorage). Nothing is saved on a server. Your text and API key are sent to the server only when you run an AI action.
                </p>
              </div>

              {/* Reset */}
              <div className="space-y-3 pt-4 border-t border-danger text-danger">
                <div className="flex items-center gap-2 pb-1 text-danger">
                  <AlertTriangle className="w-4 h-4" />
                  <h3 className="text-xs font-semibold">
                    Reset
                  </h3>
                </div>

                {showDeleteConfirm ? (
                  <div className="bg-red-50 dark:bg-red-950/20 p-3.5 border border-danger rounded-xl space-y-2 shadow-sm">
                    <p className="text-xs font-medium text-red-800 dark:text-red-400">Reset all local data?</p>
                    <p className="text-xs text-red-600 dark:text-red-500 font-sans">This cannot be undone. All settings, your saved API key, products, escalation templates, and history in this browser will be lost.</p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        className="h-8 px-3 text-xs font-medium rounded-lg border border-transparent bg-danger text-white hover:bg-danger-hover shadow-xs cursor-pointer"
                        onClick={resetLocalData}
                      >
                        Yes, reset everything
                      </button>
                      <button
                        className="h-8 px-3 text-xs font-medium rounded-lg border border-border bg-card text-foreground hover:bg-accent cursor-pointer"
                        onClick={() => setShowDeleteConfirm(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between p-3.5 bg-card border border-border rounded-xl shadow-xs">
                    <div>
                      <p className="text-xs font-medium text-foreground">Reset local data</p>
                      <p className="text-xs text-muted-foreground font-sans">Clear all settings and history from this browser</p>
                    </div>
                    <button
                      className="h-8 px-3 text-xs font-medium rounded-lg border border-danger text-danger hover:bg-danger hover:text-white transition-colors cursor-pointer"
                      onClick={() => setShowDeleteConfirm(true)}
                    >
                      Reset
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
