import React, { useState } from "react";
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
import { genId } from "../store";

export function UnitsTab() {
  const { units, setUnits, settings, deleteUnit } = useApp();
  const lang = settings.language;
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");

  // Only show non-deleted units
  const visibleUnits = units.filter((u) => !u.deleted);

  function addUnit() {
    if (!newName.trim()) return;
    // New units go to bottom
    setUnits((prev) => [
      ...prev,
      { id: genId(), name: newName.trim(), createdAt: Date.now() },
    ]);
    setNewName("");
    setShowAdd(false);
  }

  function startEdit(id: string, name: string) {
    setEditingId(id);
    setEditName(name);
  }

  function saveEdit() {
    if (!editName.trim()) return;
    setUnits((prev) =>
      prev.map((u) =>
        u.id === editingId ? { ...u, name: editName.trim() } : u,
      ),
    );
    setEditingId(null);
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  function deleteSelected() {
    const now = Date.now();
    setUnits((prev) =>
      prev.map((u) =>
        selected.has(u.id) ? { ...u, deleted: true, deletedAt: now } : u,
      ),
    );
    setSelected(new Set());
    setSelectMode(false);
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="px-4 py-3 flex items-center gap-2 border-b border-gray-100">
        {!selectMode ? (
          <>
            <span className="text-gray-600 text-sm">
              {visibleUnits.length} {t("units", lang)}
            </span>
            <div className="ml-auto flex gap-2">
              <button
                type="button"
                onClick={() => setSelectMode(true)}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
              >
                {t("select", lang)}
              </button>
              <button
                type="button"
                onClick={() => setShowAdd(true)}
                className="bg-blue-600 text-white rounded-lg px-3 py-1.5 text-sm font-medium"
              >
                + {t("addUnit", lang)}
              </button>
            </div>
          </>
        ) : (
          <>
            <span className="text-gray-600 text-sm">
              {visibleUnits.length} {t("units", lang)}
            </span>
            <button
              type="button"
              onClick={() => {
                setSelected(new Set(visibleUnits.map((u) => u.id)));
              }}
              className="ml-2 bg-blue-100 text-blue-700 rounded-full px-3 py-1 text-sm"
            >
              {t("selectAll", lang)}
            </button>
            <button
              type="button"
              onClick={deleteSelected}
              className="bg-red-500 text-white rounded-lg px-3 py-1.5 text-sm flex items-center gap-1"
            >
              <TrashIcon size={14} /> {t("delete", lang)} ({selected.size})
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
          </>
        )}
      </div>

      {/* Add form */}
      {showAdd && (
        <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
          <p className="font-semibold text-sm mb-2">{t("addUnit", lang)}</p>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addUnit()}
            placeholder={t("unitName", lang)}
            className="w-full border border-blue-500 rounded-lg px-3 py-2 text-sm outline-none mb-2"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={addUnit}
              className="flex-1 bg-blue-600 text-white rounded-lg py-2 text-sm"
            >
              {t("save", lang)}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAdd(false);
                setNewName("");
              }}
              className="flex-1 border border-gray-300 rounded-lg py-2 text-sm"
            >
              {t("cancel", lang)}
            </button>
          </div>
        </div>
      )}

      {/* Units list */}
      <div className="flex-1 overflow-y-auto">
        {visibleUnits.length === 0 && (
          <p className="text-center text-gray-400 mt-10 text-sm">
            {t("noUnits", lang)}
          </p>
        )}
        {visibleUnits.map((unit) => (
          <div key={unit.id}>
            {editingId === unit.id ? (
              <div className="px-4 py-3 bg-gray-50">
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveEdit();
                    if (e.key === "Escape") setEditingId(null);
                  }}
                  className="w-full border border-blue-500 rounded-lg px-3 py-2 text-sm outline-none mb-2"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={saveEdit}
                    className="flex-1 bg-blue-600 text-white rounded-lg py-1.5 text-sm"
                  >
                    {t("save", lang)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="flex-1 border border-gray-300 rounded-lg py-1.5 text-sm"
                  >
                    {t("cancel", lang)}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center px-4 py-3 border-b border-gray-100">
                {selectMode && (
                  <input
                    type="checkbox"
                    checked={selected.has(unit.id)}
                    onChange={() => toggleSelect(unit.id)}
                    className="mr-3 w-4 h-4"
                  />
                )}
                <div className="flex-1">
                  <p className="font-semibold text-gray-900">{unit.name}</p>
                </div>
                {!selectMode && (
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => startEdit(unit.id, unit.name)}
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
                          <AlertDialogTitle>
                            Delete "{unit.name}"?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            This unit will be moved to Trash and permanently
                            deleted after 30 days.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>
                            {t("cancel", lang)}
                          </AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteUnit(unit.id)}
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
            )}
          </div>
        ))}
      </div>
    </div>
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
