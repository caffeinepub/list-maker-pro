import type React from "react";
import { useRef, useState } from "react";
import { useApp } from "../App";
import { t } from "../i18n";
import {
  type PinConfig,
  hashPin,
  loadPinConfig,
  savePinConfig,
  verifyPin,
} from "../security/pinUtils";
import { type HeaderFooter, genId } from "../store";

type Page = "main" | "trash" | "archived";

export function SettingsTab() {
  const [page, setPage] = useState<Page>("main");
  if (page === "trash") return <TrashPage onBack={() => setPage("main")} />;
  if (page === "archived")
    return <ArchivedPage onBack={() => setPage("main")} />;
  return <MainSettings onNavigate={setPage} />;
}

function MainSettings({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { settings, setSettings, lists } = useApp();
  const lang = settings.language;
  const [profile, setProfile] = useState(settings.profile);
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [hfForm, setHfForm] = useState<{
    type: "header" | "footer";
    id?: string;
    text: string;
    size: HeaderFooter["size"];
    bold: boolean;
  } | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  function saveProfile() {
    setSettings((s) => ({ ...s, profile }));
  }

  function addField() {
    if (!newFieldLabel.trim()) return;
    setSettings((s) => ({
      ...s,
      customFields: [
        ...s.customFields,
        { id: genId(), label: newFieldLabel.trim() },
      ],
    }));
    setNewFieldLabel("");
  }

  function removeField(id: string) {
    setSettings((s) => ({
      ...s,
      customFields: s.customFields.filter((f) => f.id !== id),
    }));
  }

  function openHfAdd(type: "header" | "footer") {
    setHfForm({ type, text: "", size: "md", bold: false });
  }

  function openHfEdit(type: "header" | "footer", hf: HeaderFooter) {
    setHfForm({ type, id: hf.id, text: hf.text, size: hf.size, bold: hf.bold });
  }

  function saveHf() {
    if (!hfForm || !hfForm.text.trim()) return;
    const key = hfForm.type === "header" ? "headers" : "footers";
    setSettings((s) => {
      const list = s[key];
      if (hfForm.id) {
        return {
          ...s,
          [key]: list.map((h) =>
            h.id === hfForm!.id
              ? {
                  ...h,
                  text: hfForm!.text.trim(),
                  size: hfForm!.size,
                  bold: hfForm!.bold,
                }
              : h,
          ),
        };
      }
      return {
        ...s,
        [key]: [
          ...list,
          {
            id: genId(),
            text: hfForm!.text.trim(),
            size: hfForm!.size,
            bold: hfForm!.bold,
            order: list.length,
          },
        ],
      };
    });
    setHfForm(null);
  }

  function removeHf(type: "header" | "footer", id: string) {
    const key = type === "header" ? "headers" : "footers";
    setSettings((s) => ({ ...s, [key]: s[key].filter((h) => h.id !== id) }));
  }

  function moveHf(type: "header" | "footer", id: string, dir: -1 | 1) {
    const key = type === "header" ? "headers" : "footers";
    setSettings((s) => {
      const arr = [...s[key]];
      const idx = arr.findIndex((h) => h.id === id);
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= arr.length) return s;
      [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
      return { ...s, [key]: arr };
    });
  }

  function exportAll() {
    const data = {
      units: JSON.parse(localStorage.getItem("lmp_units") || "[]"),
      items: JSON.parse(localStorage.getItem("lmp_items") || "[]"),
      lists: JSON.parse(localStorage.getItem("lmp_lists") || "[]"),
      settings: JSON.parse(localStorage.getItem("lmp_settings") || "{}"),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "listmaker-backup.json";
    a.click();
  }

  function importAll(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (data.units)
          localStorage.setItem("lmp_units", JSON.stringify(data.units));
        if (data.items)
          localStorage.setItem("lmp_items", JSON.stringify(data.items));
        if (data.lists)
          localStorage.setItem("lmp_lists", JSON.stringify(data.lists));
        if (data.settings)
          localStorage.setItem("lmp_settings", JSON.stringify(data.settings));
        window.location.reload();
      } catch {
        alert("Invalid file");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  const archivedCount = lists.filter((l) => l.archived && !l.deleted).length;
  const sizeLabel: Record<HeaderFooter["size"], string> = {
    xs: t("xs", lang),
    sm: t("sm", lang),
    md: t("md", lang),
    lg: t("lg", lang),
    xl: t("xl", lang),
  };

  return (
    <div className="overflow-y-auto h-full">
      {/* Language */}
      <Section>
        <SectionTitle>{t("language", lang)}</SectionTitle>
        <p className="text-gray-500 text-sm mb-3">
          {t("selectLanguage", lang)}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSettings((s) => ({ ...s, language: "en" }))}
            className={`flex-1 py-2 rounded-lg text-sm font-medium border ${lang === "en" ? "bg-blue-600 text-white border-blue-600" : "border-gray-300 text-gray-700"}`}
          >
            {t("english", lang)}
          </button>
          <button
            type="button"
            onClick={() => setSettings((s) => ({ ...s, language: "hi" }))}
            className={`flex-1 py-2 rounded-lg text-sm font-medium border ${lang === "hi" ? "bg-blue-600 text-white border-blue-600" : "border-gray-300 text-gray-700"}`}
          >
            {t("hindi", lang)}
          </button>
        </div>
      </Section>
      {/* User Profile */}
      <Section>
        <SectionTitle>{t("userProfile", lang)}</SectionTitle>
        <p className="text-gray-500 text-sm mb-3">{t("profileNote", lang)}</p>
        <label
          htmlFor="profile-name"
          className="text-sm font-medium block mb-1"
        >
          {t("name", lang)}
        </label>
        <input
          id="profile-name"
          value={profile.name}
          onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none mb-3"
        />
        <label
          htmlFor="profile-mobile"
          className="text-sm font-medium block mb-1"
        >
          {t("mobileNumber", lang)}
        </label>
        <input
          id="profile-mobile"
          value={profile.mobile}
          onChange={(e) =>
            setProfile((p) => ({ ...p, mobile: e.target.value }))
          }
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none mb-3"
        />
        <label
          htmlFor="profile-address"
          className="text-sm font-medium block mb-1"
        >
          {t("address", lang)}
        </label>
        <input
          id="profile-address"
          value={profile.address}
          onChange={(e) =>
            setProfile((p) => ({ ...p, address: e.target.value }))
          }
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none mb-3"
        />
        <button
          type="button"
          onClick={saveProfile}
          className="w-full bg-blue-600 text-white rounded-lg py-2.5 text-sm font-medium"
        >
          {t("save", lang)}
        </button>
      </Section>
      {/* Custom Fields */}
      <Section>
        <SectionTitle>{t("customFields", lang)}</SectionTitle>
        <p className="text-gray-500 text-sm mb-3">
          {t("customFieldsNote", lang)}
        </p>
        {settings.customFields.map((f) => (
          <div
            key={f.id}
            className="flex items-center border border-gray-200 rounded-lg px-3 py-2.5 mb-2"
          >
            <span className="flex-1 text-sm">{f.label}</span>
            <button
              type="button"
              onClick={() => removeField(f.id)}
              className="text-gray-400"
            >
              <TrashIcon size={16} />
            </button>
          </div>
        ))}
        <div className="flex gap-2">
          <input
            value={newFieldLabel}
            onChange={(e) => setNewFieldLabel(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addField()}
            placeholder={t("fieldLabel", lang)}
            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none"
          />
          <button
            type="button"
            onClick={addField}
            className="bg-blue-600 text-white rounded-lg px-3 py-2 text-sm"
          >
            {t("addField", lang)}
          </button>
        </div>
      </Section>
      {/* Headers */}
      <Section>
        <div className="flex items-center justify-between mb-3">
          <SectionTitle className="mb-0">{t("headers", lang)}</SectionTitle>
          <button
            type="button"
            onClick={() => openHfAdd("header")}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
          >
            + {t("addHeader", lang)}
          </button>
        </div>
        {settings.headers.map((h, i) => (
          <HFRow
            key={h.id}
            hf={h}
            index={i}
            total={settings.headers.length}
            onEdit={() => openHfEdit("header", h)}
            onDelete={() => removeHf("header", h.id)}
            onMove={(dir) => moveHf("header", h.id, dir)}
          />
        ))}
      </Section>
      {/* Footers */}
      <Section>
        <div className="flex items-center justify-between mb-3">
          <SectionTitle className="mb-0">{t("footers", lang)}</SectionTitle>
          <button
            type="button"
            onClick={() => openHfAdd("footer")}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
          >
            + {t("addFooter", lang)}
          </button>
        </div>
        {settings.footers.map((h, i) => (
          <HFRow
            key={h.id}
            hf={h}
            index={i}
            total={settings.footers.length}
            onEdit={() => openHfEdit("footer", h)}
            onDelete={() => removeHf("footer", h.id)}
            onMove={(dir) => moveHf("footer", h.id, dir)}
          />
        ))}
      </Section>
      {/* Security */}
      <SecuritySection lang={lang} />
      {/* Data Export/Import */}{" "}
      <Section>
        <SectionTitle>{t("dataExportImport", lang)}</SectionTitle>
        <p className="text-gray-500 text-sm mb-3">
          {t("dataExportNote", lang)}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={exportAll}
            className="flex-1 border border-gray-300 rounded-lg py-2.5 text-sm flex items-center justify-center gap-2"
          >
            <DownloadIcon size={16} />
            {t("exportAll", lang)}
          </button>
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="flex-1 border border-gray-300 rounded-lg py-2.5 text-sm flex items-center justify-center gap-2"
          >
            <UploadIcon size={16} />
            {t("importData", lang)}
          </button>
          <input
            ref={importRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={importAll}
          />
        </div>
      </Section>
      {/* Trash & Archived */}
      <Section>
        <button
          type="button"
          onClick={() => onNavigate("trash")}
          className="w-full flex items-center border border-gray-200 rounded-xl px-4 py-3 mb-2"
        >
          <TrashIcon size={20} />
          <span className="flex-1 text-left ml-3 font-medium">
            {t("trash", lang)}
          </span>
          <span className="text-gray-500 text-sm mr-2">
            {lists.filter((l) => l.deleted).length} {t("itemsWord", lang)}
          </span>
          <ChevronRight />
        </button>
        <button
          type="button"
          onClick={() => onNavigate("archived")}
          className="w-full flex items-center border border-gray-200 rounded-xl px-4 py-3"
        >
          <ArchiveIcon />
          <span className="flex-1 text-left ml-3 font-medium">
            {t("archivedLists", lang)}
          </span>
          <span className="text-gray-500 text-sm mr-2">
            {archivedCount} {t("listsWord", lang).toLowerCase()}
          </span>
          <ChevronRight />
        </button>
      </Section>
      {/* HF Form Modal */}
      {hfForm && (
        <div
          className="fixed inset-0 bg-black/40 flex items-end z-50"
          onClick={() => setHfForm(null)}
          onKeyDown={(e) => e.key === "Escape" && setHfForm(null)}
          role="presentation"
        >
          <div
            className="bg-white w-full max-w-md mx-auto rounded-t-2xl p-4"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <p className="font-semibold mb-3">
              {hfForm.id
                ? t("edit", lang)
                : hfForm.type === "header"
                  ? t("addHeader", lang)
                  : t("addFooter", lang)}
            </p>
            <label
              htmlFor="hf-text-field"
              className="text-sm font-medium block mb-1"
            >
              Text
            </label>
            <input
              id="hf-text-field"
              value={hfForm.text}
              onChange={(e) =>
                setHfForm((f) => (f ? { ...f, text: e.target.value } : f))
              }
              className="w-full border border-blue-500 rounded-lg px-3 py-2 text-sm outline-none mb-3"
            />
            <div className="flex gap-3 mb-3">
              <div className="flex-1">
                <label
                  htmlFor="hf-size-select"
                  className="text-sm font-medium block mb-1"
                >
                  {t("size", lang)}
                </label>
                <select
                  id="hf-size-select"
                  value={hfForm.size}
                  onChange={(e) =>
                    setHfForm((f) =>
                      f
                        ? { ...f, size: e.target.value as HeaderFooter["size"] }
                        : f,
                    )
                  }
                  className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm outline-none"
                >
                  {(
                    ["xs", "sm", "md", "lg", "xl"] as HeaderFooter["size"][]
                  ).map((s) => (
                    <option key={s} value={s}>
                      {sizeLabel[s]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end pb-0.5">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={hfForm.bold}
                    onChange={(e) =>
                      setHfForm((f) =>
                        f ? { ...f, bold: e.target.checked } : f,
                      )
                    }
                    className="w-4 h-4"
                  />
                  {t("bold", lang)}
                </label>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={saveHf}
                className="flex-1 bg-blue-600 text-white rounded-lg py-2.5 text-sm"
              >
                {t("save", lang)}
              </button>
              <button
                type="button"
                onClick={() => setHfForm(null)}
                className="border border-gray-300 rounded-lg px-4 py-2.5 text-sm"
              >
                {t("cancel", lang)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function HFRow({
  hf,
  index,
  total,
  onEdit,
  onDelete,
  onMove,
}: {
  hf: HeaderFooter;
  index: number;
  total: number;
  onEdit: () => void;
  onDelete: () => void;
  onMove: (d: -1 | 1) => void;
}) {
  const sizeClass: Record<HeaderFooter["size"], string> = {
    xs: "text-xs",
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
    xl: "text-2xl",
  };
  return (
    <div className="flex items-center border border-gray-200 rounded-lg px-3 py-3 mb-2">
      <span
        className={`flex-1 ${sizeClass[hf.size]} ${hf.bold ? "font-bold" : ""}`}
      >
        {hf.text}
      </span>
      <button
        type="button"
        onClick={() => onMove(-1)}
        disabled={index === 0}
        className="text-gray-300 px-1"
      >
        <ArrowUp />
      </button>
      <button
        type="button"
        onClick={() => onMove(1)}
        disabled={index === total - 1}
        className="text-gray-300 px-1"
      >
        <ArrowDown />
      </button>
      <button type="button" onClick={onEdit} className="text-gray-400 px-1">
        <EditIcon />
      </button>
      <button type="button" onClick={onDelete} className="text-gray-400 px-1">
        <TrashIcon size={16} />
      </button>
    </div>
  );
}

function TrashPage({ onBack }: { onBack: () => void }) {
  const {
    lists,
    setLists,
    items,
    setItems,
    units,
    setUnits,
    settings,
    restoreItem,
    restoreUnit,
    permanentDeleteItem,
    permanentDeleteUnit,
  } = useApp();
  const lang = settings.language;
  const [filter, setFilter] = useState<"all" | "lists" | "items" | "units">(
    "all",
  );
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const now = Date.now();
  const THIRTY_DAYS = 30 * 86400000;

  type TrashEntry = {
    type: "list" | "item" | "unit";
    id: string;
    name: string;
    deletedAt: number | null | undefined;
  };

  const trashedLists = lists.filter(
    (l) => l.deleted && l.deletedAt && now - l.deletedAt < THIRTY_DAYS,
  );
  const trashedItems = items.filter(
    (i) => i.deleted && i.deletedAt && now - i.deletedAt! < THIRTY_DAYS,
  );
  const trashedUnits = units.filter(
    (u) => u.deleted && u.deletedAt && now - u.deletedAt! < THIRTY_DAYS,
  );

  const allTrash: TrashEntry[] = [
    ...trashedLists.map((l) => ({
      type: "list" as const,
      id: l.id,
      name: l.name,
      deletedAt: l.deletedAt,
    })),
    ...trashedItems.map((i) => ({
      type: "item" as const,
      id: i.id,
      name: i.name,
      deletedAt: i.deletedAt,
    })),
    ...trashedUnits.map((u) => ({
      type: "unit" as const,
      id: u.id,
      name: u.name,
      deletedAt: u.deletedAt,
    })),
  ].sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0));

  const filteredTrash =
    filter === "all"
      ? allTrash
      : filter === "lists"
        ? allTrash.filter((x) => x.type === "list")
        : filter === "items"
          ? allTrash.filter((x) => x.type === "item")
          : allTrash.filter((x) => x.type === "unit");

  const daysLeft = (deletedAt: number | null | undefined) =>
    deletedAt ? Math.max(0, 30 - Math.floor((now - deletedAt) / 86400000)) : 0;

  function restoreEntry(entry: TrashEntry) {
    if (entry.type === "list") {
      setLists((prev) =>
        prev.map((l) =>
          l.id === entry.id ? { ...l, deleted: false, deletedAt: null } : l,
        ),
      );
    } else if (entry.type === "item") {
      restoreItem(entry.id);
    } else {
      restoreUnit(entry.id);
    }
  }

  function permaDeleteEntry(entry: TrashEntry) {
    if (entry.type === "list") {
      setLists((prev) => prev.filter((l) => l.id !== entry.id));
    } else if (entry.type === "item") {
      permanentDeleteItem(entry.id);
    } else {
      permanentDeleteUnit(entry.id);
    }
  }

  function emptyTrash() {
    setLists((prev) => prev.filter((l) => !l.deleted));
    setItems((prev) => prev.filter((i) => !i.deleted));
    setUnits((prev) => prev.filter((u) => !u.deleted));
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  function restoreSelected() {
    filteredTrash.filter((e) => selectedIds.has(e.id)).forEach(restoreEntry);
    setSelectedIds(new Set());
    setSelectMode(false);
  }

  function deleteSelected() {
    filteredTrash
      .filter((e) => selectedIds.has(e.id))
      .forEach(permaDeleteEntry);
    setSelectedIds(new Set());
    setSelectMode(false);
  }

  const typeLabel = (type: string) => {
    if (type === "list") return t("list", lang);
    if (type === "item") return t("item", lang);
    return t("unit", lang);
  };

  const typeBadgeColor = (type: string) => {
    if (type === "list") return "bg-blue-100 text-blue-700";
    if (type === "item") return "bg-green-100 text-green-700";
    return "bg-purple-100 text-purple-700";
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 flex items-center border-b border-gray-200">
        <button type="button" onClick={onBack} className="mr-3 text-gray-600">
          <BackIcon />
        </button>
        <span className="font-semibold text-base">{t("trash", lang)}</span>
        <div className="ml-auto flex gap-2">
          {!selectMode ? (
            <>
              <button
                type="button"
                onClick={() => setSelectMode(true)}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
              >
                {t("select", lang)}
              </button>
              <button
                type="button"
                onClick={emptyTrash}
                className="border border-red-400 text-red-500 rounded-lg px-3 py-1.5 text-sm flex items-center gap-1"
              >
                <TrashIcon size={14} />
                {t("emptyTrash", lang)}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={restoreSelected}
                className="bg-blue-600 text-white rounded-lg px-3 py-1.5 text-sm"
              >
                {t("restore", lang)} ({selectedIds.size})
              </button>
              <button
                type="button"
                onClick={deleteSelected}
                className="bg-red-500 text-white rounded-lg px-3 py-1.5 text-sm flex items-center gap-1"
              >
                <TrashIcon size={14} /> ({selectedIds.size})
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectMode(false);
                  setSelectedIds(new Set());
                }}
                className="text-sm text-gray-600"
              >
                {t("cancel", lang)}
              </button>
            </>
          )}
        </div>
      </div>
      <p className="px-4 py-2 text-gray-500 text-xs">{t("trashNote", lang)}</p>
      <div className="px-4 py-2 flex gap-2">
        {(["all", "lists", "items", "units"] as const).map((f) => (
          <button
            type="button"
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1 rounded-full text-sm ${filter === f ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600"}`}
          >
            {f === "all"
              ? t("all", lang)
              : f === "lists"
                ? t("listsWord", lang)
                : f === "items"
                  ? t("items", lang)
                  : t("unitsWord", lang)}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-2">
        {filteredTrash.map((entry) => (
          <div
            key={entry.id}
            className="flex items-center border border-gray-200 rounded-xl px-4 py-3 mb-2"
          >
            {selectMode && (
              <input
                type="checkbox"
                checked={selectedIds.has(entry.id)}
                onChange={() => toggleSelect(entry.id)}
                className="mr-3 w-4 h-4"
              />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-medium ${typeBadgeColor(entry.type)}`}
                >
                  {typeLabel(entry.type)}
                </span>
                <p className="font-semibold truncate">{entry.name}</p>
              </div>
              <p className="text-gray-500 text-xs">
                {t("deletedOn", lang)}{" "}
                {entry.deletedAt
                  ? new Date(entry.deletedAt).toLocaleDateString("en-GB")
                  : ""}{" "}
                · {daysLeft(entry.deletedAt)}d {t("dLeft", lang)}
              </p>
            </div>
            {!selectMode && (
              <>
                <button
                  type="button"
                  onClick={() => restoreEntry(entry)}
                  className="text-gray-400 mr-3"
                >
                  <RestoreIcon />
                </button>
                <button
                  type="button"
                  onClick={() => permaDeleteEntry(entry)}
                  className="text-gray-400"
                >
                  <TrashIcon />
                </button>
              </>
            )}
          </div>
        ))}
        {filteredTrash.length === 0 && (
          <p className="text-center text-gray-400 mt-8 text-sm">Empty</p>
        )}
      </div>
    </div>
  );
}

function ArchivedPage({ onBack }: { onBack: () => void }) {
  const { lists, setLists, settings } = useApp();
  const lang = settings.language;
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const archived = lists.filter((l) => l.archived && !l.deleted);

  function restore(id: string) {
    setLists((prev) =>
      prev.map((l) => (l.id === id ? { ...l, archived: false } : l)),
    );
  }

  function deleteList(id: string) {
    setLists((prev) =>
      prev.map((l) =>
        l.id === id
          ? { ...l, deleted: true, deletedAt: Date.now(), archived: false }
          : l,
      ),
    );
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  function restoreSelected() {
    setLists((prev) =>
      prev.map((l) => (selectedIds.has(l.id) ? { ...l, archived: false } : l)),
    );
    setSelectedIds(new Set());
    setSelectMode(false);
  }

  function deleteSelected() {
    const now = Date.now();
    setLists((prev) =>
      prev.map((l) =>
        selectedIds.has(l.id)
          ? { ...l, deleted: true, deletedAt: now, archived: false }
          : l,
      ),
    );
    setSelectedIds(new Set());
    setSelectMode(false);
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 flex items-center border-b border-gray-200">
        <button type="button" onClick={onBack} className="mr-3 text-gray-600">
          <BackIcon />
        </button>
        <span className="font-semibold text-base">
          {t("archivedLists", lang)}
        </span>
        <div className="ml-auto flex gap-2">
          {!selectMode ? (
            <button
              type="button"
              onClick={() => setSelectMode(true)}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
            >
              {t("select", lang)}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={restoreSelected}
                className="bg-blue-600 text-white rounded-lg px-3 py-1.5 text-sm"
              >
                {t("restore", lang)} ({selectedIds.size})
              </button>
              <button
                type="button"
                onClick={deleteSelected}
                className="bg-red-500 text-white rounded-lg px-3 py-1.5 text-sm flex items-center gap-1"
              >
                <TrashIcon size={14} /> ({selectedIds.size})
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectMode(false);
                  setSelectedIds(new Set());
                }}
                className="text-sm text-gray-600"
              >
                {t("cancel", lang)}
              </button>
            </>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {archived.map((l) => (
          <div
            key={l.id}
            className="flex items-center border border-gray-200 rounded-xl px-4 py-3 mb-2"
          >
            {selectMode && (
              <input
                type="checkbox"
                checked={selectedIds.has(l.id)}
                onChange={() => toggleSelect(l.id)}
                className="mr-3 w-4 h-4"
              />
            )}
            <div className="flex-1">
              <p className="font-semibold">{l.name}</p>
              <p className="text-gray-500 text-xs">
                {l.snapshot.items.length} {t("itemsWord", lang)} ·{" "}
                {new Date(l.createdAt).toLocaleDateString("en-GB")}
              </p>
            </div>
            {!selectMode && (
              <>
                <button
                  type="button"
                  onClick={() => restore(l.id)}
                  className="text-gray-400 mr-3"
                >
                  <RestoreIcon />
                </button>
                <button
                  type="button"
                  onClick={() => deleteList(l.id)}
                  className="text-gray-400"
                >
                  <TrashIcon />
                </button>
              </>
            )}
          </div>
        ))}
        {archived.length === 0 && (
          <p className="text-center text-gray-400 mt-8 text-sm">
            No archived lists
          </p>
        )}
      </div>
    </div>
  );
}

function SecuritySection({ lang }: { lang: "en" | "hi" }) {
  const [config, setConfigState] = useState<{
    personalPinHash: string | null;
    setupComplete: boolean;
  }>(() => loadPinConfig());

  const [showEnable, setShowEnable] = useState(false);
  const [showChange, setShowChange] = useState(false);
  const [showDisableConfirm, setShowDisableConfirm] = useState(false);

  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [formError, setFormError] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const pinEnabled = config.setupComplete && config.personalPinHash !== null;

  function persistConfig(c: {
    personalPinHash: string | null;
    setupComplete: boolean;
  }) {
    savePinConfig(c);
    setConfigState(c);
  }

  function resetForm() {
    setNewPin("");
    setConfirmPin("");
    setFormError("");
    setShowEnable(false);
    setShowChange(false);
  }

  async function handleSavePin() {
    setFormError("");
    if (newPin.length < 4 || newPin.length > 8) {
      setFormError(t("pinTooShort", lang));
      return;
    }
    if (newPin !== confirmPin) {
      setFormError(t("pinMismatch", lang));
      return;
    }
    setFormLoading(true);
    try {
      const hash = await hashPin(newPin);
      const updated = { personalPinHash: hash, setupComplete: true };
      persistConfig(updated);
      resetForm();
      setSuccessMsg(pinEnabled ? t("pinUpdated", lang) : t("pinEnabled", lang));
      setTimeout(() => setSuccessMsg(""), 3000);
    } finally {
      setFormLoading(false);
    }
  }

  function handleDisablePin() {
    const updated = { personalPinHash: null, setupComplete: true };
    persistConfig(updated);
    setShowDisableConfirm(false);
    setSuccessMsg(t("pinDisabled", lang));
    setTimeout(() => setSuccessMsg(""), 3000);
  }

  return (
    <Section>
      <SectionTitle>{t("securityTitle", lang)}</SectionTitle>
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-sm font-medium">{t("pinProtection", lang)}</p>
          <p
            className={`text-xs mt-0.5 ${pinEnabled ? "text-green-600" : "text-gray-400"}`}
          >
            {pinEnabled ? t("pinOn", lang) : t("pinOff", lang)}
          </p>
        </div>
        <button
          type="button"
          className={`w-11 h-6 rounded-full relative cursor-pointer transition-colors border-0 ${pinEnabled ? "bg-blue-600" : "bg-gray-300"}`}
          onClick={() => {
            if (pinEnabled) setShowDisableConfirm(true);
            else {
              setShowEnable(true);
              setShowChange(false);
            }
          }}
          aria-label={t("pinProtection", lang)}
          data-ocid="pin-toggle"
        >
          <div
            className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${pinEnabled ? "left-5" : "left-0.5"}`}
          />
        </button>
      </div>

      {pinEnabled && !showChange && (
        <button
          type="button"
          onClick={() => {
            setShowChange(true);
            setShowEnable(false);
          }}
          className="text-sm text-blue-600 font-medium mb-2"
          data-ocid="pin-change-btn"
        >
          {t("changePIN", lang)}
        </button>
      )}

      {(showEnable || showChange) && (
        <div className="bg-gray-50 rounded-xl p-4 mt-2 space-y-3">
          <div>
            <label
              htmlFor="sec-new-pin"
              className="text-sm font-medium block mb-1"
            >
              {t("newPIN", lang)}
            </label>
            <input
              id="sec-new-pin"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              value={newPin}
              onChange={(e) =>
                setNewPin(e.target.value.replace(/\D/g, "").slice(0, 8))
              }
              maxLength={8}
              autoComplete="off"
              placeholder="4–8 digits"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500"
              data-ocid="pin-new-input"
            />
          </div>
          <div>
            <label
              htmlFor="sec-confirm-pin"
              className="text-sm font-medium block mb-1"
            >
              {t("confirmPIN", lang)}
            </label>
            <input
              id="sec-confirm-pin"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              value={confirmPin}
              onChange={(e) =>
                setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 8))
              }
              maxLength={8}
              autoComplete="off"
              placeholder="4–8 digits"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:border-blue-500"
              data-ocid="pin-confirm-input"
            />
          </div>
          {formError && (
            <p className="text-red-500 text-xs" role="alert">
              {formError}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSavePin}
              disabled={formLoading}
              className="flex-1 bg-blue-600 text-white rounded-lg py-2 text-sm font-medium disabled:opacity-50"
              data-ocid="pin-save-btn"
            >
              {formLoading ? "Saving…" : t("savePIN", lang)}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="border border-gray-300 rounded-lg px-4 py-2 text-sm"
            >
              {t("cancel", lang)}
            </button>
          </div>
        </div>
      )}

      {successMsg && (
        <output className="block text-green-600 text-xs mt-2 font-medium">
          {successMsg}
        </output>
      )}

      {/* Disable confirmation dialog */}
      {showDisableConfirm && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-6"
          onClick={() => setShowDisableConfirm(false)}
          onKeyDown={(e) => e.key === "Escape" && setShowDisableConfirm(false)}
          role="presentation"
        >
          <div
            className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <h3 className="font-bold text-base mb-2">
              {t("disablePIN", lang)}
            </h3>
            <p className="text-sm text-gray-500 mb-5">
              {t("pinDisableConfirm", lang)}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleDisablePin}
                className="flex-1 bg-red-500 text-white rounded-lg py-2.5 text-sm font-medium"
                data-ocid="pin-disable-confirm-btn"
              >
                {t("disablePIN", lang)}
              </button>
              <button
                type="button"
                onClick={() => setShowDisableConfirm(false)}
                className="border border-gray-300 rounded-lg px-4 py-2.5 text-sm"
              >
                {t("cancel", lang)}
              </button>
            </div>
          </div>
        </div>
      )}
    </Section>
  );
}

function Section({ children }: { children: React.ReactNode }) {
  return <div className="px-4 py-4 border-b border-gray-100">{children}</div>;
}
function SectionTitle({
  children,
  className = "mb-2",
}: { children: React.ReactNode; className?: string }) {
  return <h2 className={`font-bold text-base ${className}`}>{children}</h2>;
}
function EditIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}
function TrashIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4h6v2" />
    </svg>
  );
}
function ArrowUp() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <polyline points="18 15 12 9 6 15" />
    </svg>
  );
}
function ArrowDown() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}
function ChevronRight() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}
function BackIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}
function RestoreIcon() {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}
function DownloadIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}
function UploadIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}
function ArchiveIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <polyline points="21 8 21 21 3 21 3 8" />
      <rect x="1" y="3" width="22" height="5" />
      <line x1="10" y1="12" x2="14" y2="12" />
    </svg>
  );
}
