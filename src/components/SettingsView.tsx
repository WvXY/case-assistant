import { ProductsSettings } from '@/src/components/ProductsSettings';
import { MODEL_OPTIONS, resolveModel } from '@/src/lib/models';
import { ApiKeySettings } from '@/src/components/ApiKeySettings';
import { resetLocalData } from '@/src/lib/localData';
import { teamNameOf } from '@/src/lib/customization';
import { CustomizeSettings } from '@/src/components/CustomizeSettings';
import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { AppearanceSettings } from './AppearanceSettings';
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
  isDarkMode: boolean;
  setIsDarkMode: (isDark: boolean) => void;
  activeTab: SettingsTab;
  setActiveTab: (tab: SettingsTab) => void;
}

export type SettingsTab = 'signatures' | 'products' | 'customize' | 'appearance' | 'preferences' | 'data';

export function SettingsView({
  userSettings,
  setUserSettings,
  onSave,
  isDarkMode,
  setIsDarkMode,
  activeTab, setActiveTab
}: SettingsViewProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [previewLang, setPreviewLang] = useState<LanguageType>('EN');


  const handleSave = () => {
    onSave(userSettings);
  };

  const TEAM_NAME = teamNameOf(userSettings);
  const getPreviewSignature = (lang: LanguageType) => {
    const signoffs = { EN: 'Best regards,', JP: '以上、よろしくお願い申し上げます。', TC: '祝 順心，', SC: '祝好，', KR: '감사합니다.' };
    const name = userSettings.names?.[lang]?.trim() || userSettings.names?.EN?.trim();
    return [signoffs[lang] || signoffs.EN, name?.toLowerCase() !== TEAM_NAME.toLowerCase() && name, TEAM_NAME].filter(Boolean).join('\n');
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
        onChange={(tab) => { setShowDeleteConfirm(false); setActiveTab(tab); }}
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
            <div data-tour="signatures" className="lg:col-span-7 bg-card border border-border rounded-xl p-3.5 sm:p-4 shadow-sm space-y-4">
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

        {activeTab === 'appearance' && (
          <AppearanceSettings settings={userSettings} onChange={setUserSettings} dark={isDarkMode} setDark={setIsDarkMode} />
        )}

        {/* TAB 3: PREFERENCES & AI DEFAULTS */}
        {activeTab === 'preferences' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-start">
            <div className="lg:col-span-7 bg-card border border-border rounded-xl p-3.5 sm:p-4 shadow-sm space-y-5">
              
              <ApiKeySettings />

              {/* Default reply language */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 border-b border-border pb-1.5">
                  <h3 className="text-sm font-medium">
                    Default reply language
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground">
                  Starting language for Quick Reply and Chat Support. Auto-detect follows the customer.
                </p>
                <Select 
                  value={userSettings.defaultLanguage || 'AUTO'}
                  onValueChange={(v) => setUserSettings({ ...userSettings, defaultLanguage: v as LanguageType })}
                >
                  <SelectTrigger className="h-8 text-xs rounded-lg border border-border bg-white dark:bg-zinc-800 font-medium">
                    <SelectValue placeholder="Select target language" />
                  </SelectTrigger>
                  <SelectContent className="rounded-lg border border-border font-medium">
                    <SelectItem value="AUTO">Auto-detect</SelectItem>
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
                  Your settings, customizations, Gemini API key, products, case analyses, templates, custom skills, and history are stored only in this browser (localStorage). AI actions send the relevant text, product settings, team name and key to this server for processing by Gemini. Do not paste secrets or confidential customer data.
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
                    <p className="text-xs text-red-600 dark:text-red-500 font-sans">This cannot be undone. All settings, your saved API key, products, case analyses, templates, custom skills, and history in this browser will be lost.</p>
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
