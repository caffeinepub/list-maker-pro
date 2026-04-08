import type React from "react";
import { createContext, useContext, useState } from "react";
import { t } from "./i18n";
import { PinGate } from "./security/PinGate";
import { Item, SavedList, Settings, Unit, useStore } from "./store";
import { ItemsTab } from "./tabs/ItemsTab";
import { ListsTab } from "./tabs/ListsTab";
import { SettingsTab } from "./tabs/SettingsTab";
import { UnitsTab } from "./tabs/UnitsTab";

type Tab = "lists" | "items" | "units" | "settings";

type AppContextType = ReturnType<typeof useStore>;
export const AppContext = createContext<AppContextType>(null!);
export const useApp = () => useContext(AppContext);

export default function App() {
  const store = useStore();
  const [activeTab, setActiveTab] = useState<Tab>("lists");
  const lang = store.settings.language;

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: "lists", label: t("lists", lang), icon: <ClipboardListIcon /> },
    { key: "items", label: t("items", lang), icon: <PackageIcon /> },
    { key: "units", label: t("units", lang), icon: <RulerIcon /> },
    {
      key: "settings",
      label: t("settings", lang),
      icon: <GearIcon />,
    },
  ];

  return (
    <AppContext.Provider value={store}>
      <PinGate>
        <div className="flex flex-col h-screen bg-white max-w-md mx-auto relative">
          {/* Header */}
          <div className="px-4 py-3 border-b border-gray-200 flex-shrink-0">
            <h1 className="text-xl font-bold text-gray-900">
              {t("appTitle", lang)}
            </h1>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            {activeTab === "lists" && <ListsTab />}
            {activeTab === "items" && <ItemsTab />}
            {activeTab === "units" && <UnitsTab />}
            {activeTab === "settings" && <SettingsTab />}
          </div>

          {/* Bottom Tab Bar */}
          <div className="flex-shrink-0 border-t border-gray-200 bg-white">
            <div className="flex">
              {tabs.map((tab) => (
                <button
                  type="button"
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex-1 flex flex-col items-center py-2 gap-0.5 text-xs ${
                    activeTab === tab.key ? "text-blue-600" : "text-gray-500"
                  }`}
                >
                  <span
                    className={
                      activeTab === tab.key ? "text-blue-600" : "text-gray-400"
                    }
                  >
                    {tab.icon}
                  </span>
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </PinGate>
    </AppContext.Provider>
  );
}

function ClipboardListIcon() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="8" y="2" width="8" height="4" rx="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <line x1="9" y1="11" x2="15" y2="11" />
      <line x1="9" y1="15" x2="13" y2="15" />
      <polyline points="9 11 9 11" />
    </svg>
  );
}

// Items tab: box/package icon
function PackageIcon() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  );
}

// Units tab: ruler icon
function RulerIcon() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21.3 8.7 8.7 21.3c-1 1-2.5 1-3.4 0l-2.6-2.6c-1-1-1-2.5 0-3.4L15.3 2.7c1-1 2.5-1 3.4 0l2.6 2.6c1 1 1 2.5 0 3.4Z" />
      <path d="m7.5 10.5 2 2" />
      <path d="m10.5 7.5 2 2" />
      <path d="m13.5 4.5 2 2" />
      <path d="m4.5 13.5 2 2" />
    </svg>
  );
}

// Settings tab: gear/cog icon
function GearIcon() {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}
