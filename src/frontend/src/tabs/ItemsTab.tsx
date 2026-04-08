import type React from "react";
import { useRef, useState } from "react";
import { useApp } from "../App";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "../components/ui/alert-dialog";
import { t } from "../i18n";
import { type Item, genId } from "../store";

export function ItemsTab() {
  const { items, setItems, units, setUnits, settings, deleteItem } = useApp();
  const lang = settings.language;
  const [search, setSearch] = useState("");
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [form, setForm] = useState({
    name: "",
    unitId: "",
    defaultQty: "",
    defaultNotes: "",
  });
  const [newUnitName, setNewUnitName] = useState("");
  const [showAddUnit, setShowAddUnit] = useState(false);
  const csvRef = useRef<HTMLInputElement>(null);

  // Only show non-deleted items
  const visibleItems = items.filter((i) => !i.deleted);

  const filtered = visibleItems.filter((i) =>
    i.name.toLowerCase().includes(search.toLowerCase()),
  );

  function openAdd() {
    setEditingItem(null);
    setForm({ name: "", unitId: "", defaultQty: "", defaultNotes: "" });
    setShowAddUnit(false);
    setNewUnitName("");
    setShowForm(true);
  }

  function openEdit(item: Item) {
    setEditingItem(item);
    setForm({
      name: item.name,
      unitId: item.unitId || "",
      defaultQty: item.defaultQty,
      defaultNotes: item.defaultNotes,
    });
    setShowAddUnit(false);
    setNewUnitName("");
    setShowForm(true);
  }

  function saveItem() {
    if (!form.name.trim()) return;
    if (editingItem) {
      setItems((prev) =>
        prev.map((i) =>
          i.id === editingItem.id
            ? {
                ...i,
                ...form,
                name: form.name.trim(),
                unitId: form.unitId || null,
              }
            : i,
        ),
      );
    } else {
      // New items go to bottom
      setItems((prev) => [
        ...prev,
        {
          id: genId(),
          name: form.name.trim(),
          unitId: form.unitId || null,
          defaultQty: form.defaultQty,
          defaultNotes: form.defaultNotes,
          createdAt: Date.now(),
        },
      ]);
    }
    setShowForm(false);
    setEditingItem(null);
    setShowAddUnit(false);
    setNewUnitName("");
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  function deleteSelected() {
    // Soft-delete selected items
    const now = Date.now();
    setItems((prev) =>
      prev.map((i) =>
        selected.has(i.id) ? { ...i, deleted: true, deletedAt: now } : i,
      ),
    );
    setSelected(new Set());
    setSelectMode(false);
  }

  function addUnit() {
    if (!newUnitName.trim()) return;
    const id = genId();
    // New units go to bottom
    setUnits((prev) => [
      ...prev,
      { id, name: newUnitName.trim(), createdAt: Date.now() },
    ]);
    setForm((f) => ({ ...f, unitId: id }));
    setNewUnitName("");
    setShowAddUnit(false);
  }

  // CSV format: name, unit, quantity, notes
  function exportCsv() {
    const rows = visibleItems.map((i) => {
      const unit = units.find((u) => u.id === i.unitId);
      return [i.name, unit?.name || "", i.defaultQty, i.defaultNotes]
        .map((v) => `"${v.replace(/"/g, '""')}"`)
        .join(",");
    });
    const csv = ["name,unit,quantity,notes", ...rows].join("\n");
    download("items.csv", csv, "text/csv");
  }

  function importCsv(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      // Skip header row, parse remaining lines
      const lines = text.split("\n").slice(1);
      const newItems: Item[] = [];
      const addedUnits: { id: string; name: string; createdAt: number }[] = [];
      const currentUnits = [...units];
      for (const line of lines) {
        if (!line.trim()) continue;
        const parts =
          line
            .match(/(?:"([^"]*)"|([^,]*))/g)
            ?.map((v) => v.replace(/^"|"$/g, "").replace(/""/g, '"')) || [];
        // Column order: name(0), unit(1), quantity(2), notes(3)
        const [name, unitName, qty, notes] = parts;
        if (!name) continue;
        let unitId: string | null = null;
        if (unitName) {
          const existing =
            currentUnits.find((u) => u.name === unitName && !u.deleted) ||
            addedUnits.find((u) => u.name === unitName);
          if (existing) {
            unitId = existing.id;
          } else {
            const id = genId();
            addedUnits.push({ id, name: unitName, createdAt: Date.now() });
            currentUnits.push({ id, name: unitName, createdAt: Date.now() });
            unitId = id;
          }
        }
        newItems.push({
          id: genId(),
          name,
          unitId,
          defaultQty: qty || "",
          defaultNotes: notes || "",
          createdAt: Date.now(),
        });
      }
      // New units and items append to bottom
      if (addedUnits.length) setUnits((prev) => [...prev, ...addedUnits]);
      setItems((prev) => [...prev, ...newItems]);
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  const unitName = (unitId: string | null) =>
    unitId ? units.find((u) => u.id === unitId)?.name || "" : "";

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <div className="px-4 pt-3 pb-2">
        {/* Item count */}
        <p className="text-sm text-gray-500 mb-2">
          {visibleItems.length} {t("items", lang)}
        </p>
        <div className="flex gap-2 mb-2">
          <div className="flex-1 flex items-center border border-gray-300 rounded-lg px-3 py-2 gap-2">
            <SearchIcon />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("searchItems", lang)}
              className="flex-1 outline-none text-sm bg-transparent"
            />
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="bg-blue-600 text-white rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap"
          >
            + {t("addItem", lang)}
          </button>
        </div>
        {!selectMode ? (
          <div className="flex gap-2">
            {/* Import first */}
            <button
              type="button"
              onClick={() => csvRef.current?.click()}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm flex items-center gap-1.5"
            >
              <UploadIcon size={18} />
              {t("importCsv", lang)}
            </button>
            {/* Export second */}
            <button
              type="button"
              onClick={exportCsv}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm flex items-center gap-1.5"
            >
              <DownloadIcon size={18} />
              {t("exportCsv", lang)}
            </button>
            {/* Select third */}
            <button
              type="button"
              onClick={() => setSelectMode(true)}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
            >
              {t("select", lang)}
            </button>
            <input
              ref={csvRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={importCsv}
            />
          </div>
        ) : (
          <div className="flex gap-2 items-center">
            <button
              type="button"
              onClick={() =>
                setSelected(new Set(visibleItems.map((i) => i.id)))
              }
              className="bg-blue-100 text-blue-700 rounded-full px-3 py-1 text-sm"
            >
              {t("selectAll", lang)}
            </button>
            <button
              type="button"
              onClick={deleteSelected}
              className="bg-red-500 text-white rounded-lg px-3 py-1.5 text-sm flex items-center gap-1"
            >
              <TrashIcon size={16} />
              {t("delete", lang)} ({selected.size})
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectMode(false);
                setSelected(new Set());
              }}
              className="ml-auto text-sm text-gray-600"
            >
              {t("cancel", lang)}
            </button>
          </div>
        )}
      </div>

      {/* Inline form */}
      {showForm && (
        <div className="mx-4 mb-3 p-4 bg-gray-50 rounded-xl border border-gray-200">
          <p className="font-semibold mb-3">
            {editingItem ? t("editItem", lang) : t("addItem", lang)}
          </p>
          <label
            htmlFor="item-name-input"
            className="text-sm font-medium block mb-1"
          >
            {t("itemName", lang)}
          </label>
          <input
            id="item-name-input"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder={t("itemName", lang)}
            className="w-full border border-blue-500 rounded-lg px-3 py-2 text-sm outline-none mb-3"
          />

          {/* Unit selector — full width, with + button */}
          <label
            htmlFor="item-unit-select"
            className="text-sm font-medium block mb-1"
          >
            {t("unitLabel", lang)}
          </label>
          <div className="flex gap-1 mb-1">
            <select
              id="item-unit-select"
              value={form.unitId}
              onChange={(e) =>
                setForm((f) => ({ ...f, unitId: e.target.value }))
              }
              className="flex-1 border border-gray-300 rounded-lg px-2 py-2 text-sm outline-none"
            >
              <option value="">{t("noUnit", lang)}</option>
              {units
                .filter((u) => !u.deleted)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
            </select>
            <button
              type="button"
              onClick={() => setShowAddUnit((v) => !v)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
              title="Add new unit"
            >
              +
            </button>
          </div>

          {/* Add unit inline form — appears below unit, above quantity */}
          {showAddUnit && (
            <div className="flex gap-1 mb-3">
              <input
                value={newUnitName}
                onChange={(e) => setNewUnitName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addUnit()}
                placeholder={t("unitName", lang)}
                className="flex-1 border border-gray-300 rounded-lg px-2 py-1.5 text-sm outline-none"
              />
              <button
                type="button"
                onClick={addUnit}
                className="bg-blue-600 text-white rounded-lg px-3 text-sm"
              >
                {t("save", lang)}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddUnit(false);
                  setNewUnitName("");
                }}
                className="border border-gray-300 rounded-lg px-2 text-sm"
              >
                ✕
              </button>
            </div>
          )}

          {/* Quantity — full width, below unit */}
          {!showAddUnit && <div className="mb-3" />}
          <label
            htmlFor="item-qty-input"
            className="text-sm font-medium block mb-1"
          >
            {t("defaultQuantity", lang)}
          </label>
          <input
            id="item-qty-input"
            value={form.defaultQty}
            onChange={(e) =>
              setForm((f) => ({ ...f, defaultQty: e.target.value }))
            }
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none mb-3"
          />

          <label
            htmlFor="item-notes-input"
            className="text-sm font-medium block mb-1"
          >
            {t("notes", lang)}
          </label>
          <input
            id="item-notes-input"
            value={form.defaultNotes}
            onChange={(e) =>
              setForm((f) => ({ ...f, defaultNotes: e.target.value }))
            }
            placeholder={t("notes", lang)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none mb-3"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={saveItem}
              className="flex-1 bg-blue-600 text-white rounded-lg py-2 text-sm"
            >
              {t("save", lang)}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingItem(null);
                setShowAddUnit(false);
                setNewUnitName("");
              }}
              className="border border-gray-300 rounded-lg px-4 py-2 text-sm"
            >
              {t("cancel", lang)}
            </button>
          </div>
        </div>
      )}

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 && !showForm && (
          <p className="text-center text-gray-400 mt-10 text-sm">
            {search ? "No results" : t("noItems", lang)}
          </p>
        )}
        {filtered.map((item) => (
          <div
            key={item.id}
            className="flex items-center px-4 py-3 border-b border-gray-100"
          >
            {selectMode && (
              <input
                type="checkbox"
                checked={selected.has(item.id)}
                onChange={() => toggleSelect(item.id)}
                className="mr-3 w-4 h-4"
              />
            )}
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-900">{item.name}</p>
              <p className="text-gray-500 text-xs">
                {unitName(item.unitId) ? `${unitName(item.unitId)} · ` : ""}
                {t("quantity", lang).charAt(0).toUpperCase() +
                  t("quantity", lang).slice(1)}
                : {item.defaultQty || "—"}
              </p>
              {item.defaultNotes && (
                <p className="text-gray-400 text-xs italic">
                  {item.defaultNotes}
                </p>
              )}
            </div>
            {!selectMode && (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="text-gray-400"
                >
                  <EditIcon />
                </button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <button type="button" className="text-gray-400">
                      <TrashIcon />
                    </button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete "{item.name}"?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This item will be moved to Trash and permanently deleted
                        after 30 days.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t("cancel", lang)}</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => deleteItem(item.id)}
                        className="bg-red-500 hover:bg-red-600"
                      >
                        {t("delete", lang)}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function download(filename: string, content: string, mime: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type: mime }));
  a.download = filename;
  a.click();
}

function SearchIcon() {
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
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}
function EditIcon() {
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
