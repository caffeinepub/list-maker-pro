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
import { ListItem, type SavedList, genId, randomColor } from "../store";

type View = "list" | "detail" | "wizard";

export function ListsTab() {
  const [view, setView] = useState<View>("list");
  const [selectedList, setSelectedList] = useState<SavedList | null>(null);
  const [editList, setEditList] = useState<SavedList | null>(null);

  if (view === "detail" && selectedList) {
    return (
      <ListDetail
        list={selectedList}
        onBack={() => setView("list")}
        onEdit={(l) => {
          setEditList(l);
          setView("wizard");
        }}
      />
    );
  }
  if (view === "wizard") {
    return (
      <ListWizard
        editList={editList}
        onBack={() => {
          setEditList(null);
          setView("list");
        }}
        onSaved={(l) => {
          setSelectedList(l);
          setEditList(null);
          setView("detail");
        }}
      />
    );
  }
  return (
    <MainListView
      onView={(l) => {
        setSelectedList(l);
        setView("detail");
      }}
      onNewList={() => {
        setEditList(null);
        setView("wizard");
      }}
      onEdit={(l) => {
        setEditList(l);
        setView("wizard");
      }}
    />
  );
}

function MainListView({
  onView,
  onNewList,
  onEdit,
}: {
  onView: (l: SavedList) => void;
  onNewList: () => void;
  onEdit: (l: SavedList) => void;
}) {
  const { lists, setLists, settings } = useApp();
  const lang = settings.language;
  const [search, setSearch] = useState("");
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const visible = lists
    .filter((l) => !l.deleted && !l.archived)
    .filter((l) => l.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => b.createdAt - a.createdAt);

  function duplicateList(l: SavedList) {
    const copy: SavedList = {
      ...l,
      id: genId(),
      createdAt: Date.now(),
      color: randomColor(),
    };
    setLists((prev) => [copy, ...prev]);
  }

  function doDeleteList(id: string) {
    setLists((prev) =>
      prev.map((l) =>
        l.id === id ? { ...l, deleted: true, deletedAt: Date.now() } : l,
      ),
    );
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
    setLists((prev) =>
      prev.map((l) =>
        selected.has(l.id) ? { ...l, deleted: true, deletedAt: now } : l,
      ),
    );
    setSelected(new Set());
    setSelectMode(false);
  }

  function archiveSelected() {
    setLists((prev) =>
      prev.map((l) => (selected.has(l.id) ? { ...l, archived: true } : l)),
    );
    setSelected(new Set());
    setSelectMode(false);
  }

  function formatDate(ts: number) {
    const d = new Date(ts);
    return `${d.toLocaleDateString("en-GB")}, ${d.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })}`;
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="px-4 py-3 border-b border-gray-100">
        {!selectMode ? (
          <div className="flex items-center gap-2 mb-2">
            <span className="text-gray-700 font-medium">
              {visible.length} {t("lists", lang)}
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
                onClick={onNewList}
                className="bg-blue-600 text-white rounded-lg px-3 py-1.5 text-sm font-medium"
              >
                + {t("newList", lang)}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 mb-2 flex-wrap">
            <span className="text-gray-700 font-medium text-sm">
              {visible.length} {t("lists", lang)}
            </span>
            <button
              type="button"
              onClick={() => setSelected(new Set(visible.map((l) => l.id)))}
              className="bg-blue-100 text-blue-700 rounded-full px-2.5 py-1 text-xs"
            >
              {t("selectAll", lang)}
            </button>
            <button
              type="button"
              onClick={() => {}}
              title="Pin"
              className="border border-gray-300 rounded-lg p-1.5"
            >
              <PinIcon />
            </button>
            <button
              type="button"
              onClick={() => {}}
              title="Unpin"
              className="border border-gray-300 rounded-lg p-1.5"
            >
              <UnpinIcon />
            </button>
            <button
              type="button"
              onClick={archiveSelected}
              title="Archive"
              className="border border-gray-300 rounded-lg p-1.5"
            >
              <ArchiveIcon />
            </button>
            <button
              type="button"
              onClick={deleteSelected}
              className="bg-red-500 text-white rounded-lg px-2.5 py-1.5 text-xs flex items-center gap-1"
            >
              <TrashIcon size={13} /> ({selected.size})
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectMode(false);
                setSelected(new Set());
              }}
              className="text-sm text-gray-600 ml-auto"
            >
              {t("cancel", lang)}
            </button>
          </div>
        )}
        <div className="flex items-center border border-gray-300 rounded-lg px-3 py-2 gap-2">
          <SearchIcon />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchLists", lang)}
            className="flex-1 outline-none text-sm bg-transparent"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {visible.length === 0 && (
          <p className="text-center text-gray-400 mt-10 text-sm">
            {t("noLists", lang)}
          </p>
        )}
        {visible.map((l) => (
          <div
            key={l.id}
            className="flex items-stretch border-b border-gray-100 cursor-pointer"
            onClick={() => !selectMode && onView(l)}
            onKeyDown={(e) => e.key === "Enter" && !selectMode && onView(l)}
          >
            <div
              className="w-1 flex-shrink-0 rounded-sm"
              style={{ backgroundColor: l.color }}
            />
            {selectMode && (
              <div
                className="pl-3 flex items-center"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
              >
                <input
                  type="checkbox"
                  checked={selected.has(l.id)}
                  onChange={() => toggleSelect(l.id)}
                  className="w-4 h-4"
                />
              </div>
            )}
            <div className="flex-1 px-4 py-3 min-w-0">
              <p className="font-bold text-gray-900 text-base">{l.name}</p>
              <p className="text-gray-500 text-xs">
                {formatDate(l.createdAt)} · {l.snapshot.items.length}{" "}
                {t("itemsWord", lang)}
              </p>
            </div>
            {!selectMode && (
              <div
                className="flex items-center gap-3 pr-4"
                onClick={(e) => e.stopPropagation()}
                onKeyDown={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => duplicateList(l)}
                  className="text-gray-400"
                >
                  <CopyIcon />
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(l)}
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
                      <AlertDialogTitle>Delete "{l.name}"?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This list will be moved to Trash and permanently deleted
                        after 30 days.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{t("cancel", lang)}</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => doDeleteList(l.id)}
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

// ---- List Detail ----
function ListDetail({
  list,
  onBack,
  onEdit,
}: { list: SavedList; onBack: () => void; onEdit: (l: SavedList) => void }) {
  const { settings, setLists } = useApp();
  const lang = settings.language;
  const [toast, setToast] = useState("");

  const sizeClass: Record<string, string> = {
    xs: "text-xs",
    sm: "text-sm",
    md: "text-base",
    lg: "text-lg",
    xl: "text-2xl",
  };

  function copyText() {
    const lines: string[] = [];
    for (const h of list.snapshot.headers) lines.push(h.text);
    const p = list.snapshot.profile;
    if (p.name) lines.push(p.name);
    if (p.mobile) lines.push(p.mobile);
    if (p.address) lines.push(p.address);
    for (const f of list.snapshot.customFieldValues) {
      if (f.value) lines.push(`${f.label}: ${f.value}`);
    }
    lines.push("");
    for (const i of list.snapshot.items)
      lines.push(
        `${i.name}  ${i.qty}${i.unit ? ` ${i.unit}` : ""}${i.notes ? ` - ${i.notes}` : ""}`,
      );
    lines.push("");
    for (const f of list.snapshot.footers) lines.push(f.text);
    navigator.clipboard.writeText(lines.join("\n")).then(() => {
      setToast(t("copied", lang));
      setTimeout(() => setToast(""), 2000);
    });
  }

  async function saveImage() {
    const listItems = list.snapshot.items;
    if (!listItems || listItems.length === 0) {
      setToast("No items to export");
      setTimeout(() => setToast(""), 2000);
      return;
    }

    const ITEMS_PER_CHUNK = 40;
    const chunks: (typeof listItems)[] = [];
    for (let i = 0; i < listItems.length; i += ITEMS_PER_CHUNK) {
      chunks.push(listItems.slice(i, i + ITEMS_PER_CHUNK));
    }

    setToast(lang === "hi" ? "छवियाँ तैयार हो रही हैं..." : "Preparing images...");

    const SCALE = 2;
    const PAD = 20 * SCALE;
    // Canvas width: enough for 2 cards side by side
    const CANVAS_W = 800 * SCALE;
    const CARD_W = (CANVAS_W - PAD * 2) / 2;
    const CARD_H = 56 * SCALE;
    const FONT_SIZE = 13 * SCALE;
    const SMALL_FONT = 11 * SCALE;

    for (let chunkIdx = 0; chunkIdx < chunks.length; chunkIdx++) {
      const chunk = chunks[chunkIdx];

      // Number of grid rows (2 items per row)
      const numRows = Math.ceil(chunk.length / 2);
      const footerH = chunks.length > 1 ? 28 * SCALE : 0;
      const canvasH = PAD + numRows * CARD_H + PAD + footerH;

      const canvas = document.createElement("canvas");
      canvas.width = CANVAS_W;
      canvas.height = canvasH;
      const ctx = canvas.getContext("2d")!;

      // White background
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw each pair of items as a row
      for (let rowIdx = 0; rowIdx < numRows; rowIdx++) {
        const rowY = PAD + rowIdx * CARD_H;
        const isEvenRow = rowIdx % 2 === 0;
        const rowBg = isEvenRow ? "#ffffff" : "#f9fafb";

        // Draw 2 cards in this row
        for (let colIdx = 0; colIdx < 2; colIdx++) {
          const itemIndex = rowIdx * 2 + colIdx;
          if (itemIndex >= chunk.length) break;

          const item = chunk[itemIndex];
          const cardX = PAD + colIdx * CARD_W;

          // Card background
          ctx.fillStyle = rowBg;
          ctx.fillRect(cardX, rowY, CARD_W, CARD_H);

          // Vertical divider between cards
          if (colIdx === 0 && chunk.length > itemIndex + 1) {
            ctx.strokeStyle = "#e5e7eb";
            ctx.lineWidth = 1 * SCALE;
            ctx.beginPath();
            ctx.moveTo(cardX + CARD_W, rowY);
            ctx.lineTo(cardX + CARD_W, rowY + CARD_H);
            ctx.stroke();
          }

          // Bottom border
          ctx.strokeStyle = "#e5e7eb";
          ctx.lineWidth = 1 * SCALE;
          ctx.beginPath();
          ctx.moveTo(cardX, rowY + CARD_H);
          ctx.lineTo(cardX + CARD_W, rowY + CARD_H);
          ctx.stroke();

          const innerPad = 10 * SCALE;
          const qtyText = `${item.qty ?? ""}${item.unit ? ` ${item.unit}` : ""}`;

          // Measure qty+unit width so we know how much space is left for name
          ctx.font = `bold ${FONT_SIZE}px system-ui, sans-serif`;
          const qtyWidth = ctx.measureText(qtyText).width;
          const nameMaxWidth = CARD_W - innerPad * 2 - qtyWidth - 8 * SCALE;

          // Item name (bold, dark) — left aligned, vertically centered (upper half if notes exist)
          ctx.font = `bold ${FONT_SIZE}px system-ui, sans-serif`;
          ctx.fillStyle = "#111827";
          ctx.textAlign = "left";
          const nameY = item.notes
            ? rowY + 18 * SCALE
            : rowY + CARD_H / 2 + FONT_SIZE / 3;

          // Truncate name if too long
          let displayName = item.name || "";
          while (
            displayName.length > 1 &&
            ctx.measureText(displayName).width > nameMaxWidth
          ) {
            displayName = displayName.slice(0, -1);
          }
          if (displayName !== (item.name || "")) displayName += "…";

          ctx.fillText(displayName, cardX + innerPad, nameY);

          // Notes (italic, gray) — below name
          if (item.notes) {
            ctx.font = `italic ${SMALL_FONT}px system-ui, sans-serif`;
            ctx.fillStyle = "#6b7280";
            ctx.textAlign = "left";
            const notesMaxWidth = CARD_W - innerPad * 2 - qtyWidth - 8 * SCALE;
            let displayNotes = item.notes;
            while (
              displayNotes.length > 1 &&
              ctx.measureText(displayNotes).width > notesMaxWidth
            ) {
              displayNotes = displayNotes.slice(0, -1);
            }
            if (displayNotes !== item.notes) displayNotes += "…";
            ctx.fillText(displayNotes, cardX + innerPad, rowY + 34 * SCALE);
          }

          // Qty + Unit (blue bold) — right aligned, vertically centered
          ctx.font = `bold ${FONT_SIZE}px system-ui, sans-serif`;
          ctx.fillStyle = "#2563eb";
          ctx.textAlign = "right";
          ctx.fillText(
            qtyText,
            cardX + CARD_W - innerPad,
            rowY + CARD_H / 2 + FONT_SIZE / 3,
          );
        }
      }

      // Part footer
      if (chunks.length > 1) {
        ctx.font = `${11 * SCALE}px system-ui, sans-serif`;
        ctx.fillStyle = "#9ca3af";
        ctx.textAlign = "right";
        const footText = `Part ${chunkIdx + 1} of ${chunks.length}`;
        ctx.fillText(
          footText,
          CANVAS_W - PAD,
          PAD + numRows * CARD_H + 20 * SCALE,
        );
      }

      // Reset textAlign before next iteration
      ctx.textAlign = "left";

      // Download
      const a = document.createElement("a");
      const suffix = chunks.length > 1 ? `-part${chunkIdx + 1}` : "";
      a.download = `${list.name}${suffix}.jpg`;
      a.href = canvas.toDataURL("image/jpeg", 0.95);
      a.click();

      if (chunkIdx < chunks.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 400));
      }
    }

    setToast(
      chunks.length > 1
        ? `Downloaded ${chunks.length} images`
        : "Image downloaded",
    );
    setTimeout(() => setToast(""), 3000);
  }

  function handlePrint() {
    const snap = list.snapshot;
    const profile = snap.profile;
    const sizeMap: Record<string, string> = {
      xs: "10px",
      sm: "12px",
      md: "15px",
      lg: "18px",
      xl: "24px",
    };

    const headersHtml = snap.headers
      .map(
        (h) =>
          `<p style="text-align:center;font-size:${sizeMap[h.size] || "15px"};font-weight:${h.bold ? "bold" : "normal"};margin:2px 0;">${escapeHtml(h.text)}</p>`,
      )
      .join("");

    const profileHtml =
      profile.name || profile.mobile || profile.address
        ? `
      <div style="text-align:center;border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;padding:10px 0;margin:10px 0;">
        ${profile.name ? `<p style="font-weight:bold;font-size:15px;margin:2px 0;">${escapeHtml(profile.name)}</p>` : ""}
        ${profile.mobile ? `<p style="font-size:13px;margin:2px 0;">${escapeHtml(profile.mobile)}</p>` : ""}
        ${profile.address ? `<p style="font-size:12px;color:#6b7280;margin:2px 0;">${escapeHtml(profile.address)}</p>` : ""}
      </div>`
        : "";

    const customHtml = snap.customFieldValues
      .filter((f) => f.value)
      .map(
        (f) =>
          `<p style="font-size:13px;margin:2px 0;"><strong>${escapeHtml(f.label)}:</strong> ${escapeHtml(f.value)}</p>`,
      )
      .join("");

    // 2-column grid matching list view: left = name + notes, right = qty+unit
    const itemsHtml = snap.items
      .map(
        (item) => `
      <div style="border-bottom:1px solid #e5e7eb;padding:10px 12px;display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
        <div style="flex:1;min-width:0;">
          <p style="font-weight:600;font-size:14px;margin:0 0 2px 0;color:#111827;">${escapeHtml(item.name || "")}</p>
          ${item.notes ? `<p style="font-size:12px;color:#6b7280;font-style:italic;margin:0;">${escapeHtml(item.notes)}</p>` : ""}
        </div>
        <span style="font-weight:700;font-size:14px;color:#2563eb;flex-shrink:0;white-space:nowrap;">${escapeHtml(String(item.qty ?? ""))}${item.unit ? ` ${escapeHtml(item.unit)}` : ""}</span>
      </div>`,
      )
      .join("");

    const footersHtml = snap.footers
      .map(
        (f) =>
          `<p style="text-align:center;font-size:${sizeMap[f.size] || "15px"};font-weight:${f.bold ? "bold" : "normal"};margin:2px 0;">${escapeHtml(f.text)}</p>`,
      )
      .join("");

    const html = `<!DOCTYPE html><html><head><title>${escapeHtml(list.name)}</title>
      <style>body{font-family:system-ui,sans-serif;padding:24px;margin:0;}@media print{@page{margin:15mm;}}</style>
      </head><body>
      ${headersHtml}
      ${profileHtml}
      ${customHtml ? `<div style="margin-bottom:10px;">${customHtml}</div>` : ""}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:0;border:1px solid #e5e7eb;border-bottom:none;border-radius:4px;overflow:hidden;">
        ${itemsHtml}
      </div>
      ${footersHtml ? `<div style="margin-top:16px;">${footersHtml}</div>` : ""}
      <script>window.onload=function(){window.print();window.onafterprint=function(){window.close();};};<\/script>
      </body></html>`;

    const pw = window.open("", "_blank", "width=800,height=600");
    if (pw) {
      pw.document.write(html);
      pw.document.close();
    }
  }

  function doDeleteList() {
    setLists((prev) =>
      prev.map((l) =>
        l.id === list.id ? { ...l, deleted: true, deletedAt: Date.now() } : l,
      ),
    );
    onBack();
  }

  const profile = list.snapshot.profile;
  const hasProfile = profile.name || profile.mobile || profile.address;
  const hasCustomFields = list.snapshot.customFieldValues.some((f) => f.value);

  return (
    <div className="flex flex-col h-full">
      {/* Header (not printed) */}
      <div className="px-4 py-3 border-b border-gray-200 flex items-start gap-2 flex-shrink-0 no-print">
        <button type="button" onClick={onBack} className="mt-0.5 text-gray-600">
          <BackIcon />
        </button>
        <div className="flex-1">
          <p className="font-bold text-lg leading-tight">{list.name}</p>
          <p className="text-gray-500 text-xs">
            {new Date(list.createdAt).toLocaleDateString("en-GB")},{" "}
            {new Date(list.createdAt).toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })}{" "}
            · {list.snapshot.items.length} {t("itemsWord", lang)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onEdit(list)}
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
              <AlertDialogTitle>Delete "{list.name}"?</AlertDialogTitle>
              <AlertDialogDescription>
                This list will be moved to Trash and permanently deleted after
                30 days.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("cancel", lang)}</AlertDialogCancel>
              <AlertDialogAction
                onClick={doDeleteList}
                className="bg-red-500 hover:bg-red-600"
              >
                {t("delete", lang)}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* Printable content */}
      <div className="flex-1 overflow-y-auto">
        <div id="list-print-area" className="bg-white p-4">
          {/* Headers */}
          {list.snapshot.headers.map((h, i) => (
            <p
              key={`h-${i}-${h.text}`}
              className={`text-center ${sizeClass[h.size] || "text-base"} ${h.bold ? "font-bold" : ""} mb-1`}
            >
              {h.text}
            </p>
          ))}

          {/* User profile */}
          {hasProfile && (
            <div className="text-center py-3 border-b border-t border-gray-200 my-2">
              {profile.name && (
                <p className="font-bold text-base">{profile.name}</p>
              )}
              {profile.mobile && <p className="text-sm">{profile.mobile}</p>}
              {profile.address && (
                <p className="text-xs text-gray-600">{profile.address}</p>
              )}
            </div>
          )}

          {/* Custom fields */}
          {hasCustomFields && (
            <div className="py-2 mb-2">
              {list.snapshot.customFieldValues
                .filter((f) => f.value)
                .map((f, i) => (
                  <p key={`cf-${i}-${f.label}`} className="text-sm">
                    <span className="font-semibold">{f.label}:</span> {f.value}
                  </p>
                ))}
            </div>
          )}

          {/* Items grid */}
          <div className="grid grid-cols-2 gap-x-4">
            {list.snapshot.items.map((item, i) => (
              <div
                key={`grid-item-${i}-${item.itemId || item.name}`}
                className="border-b border-gray-200 py-2 flex items-start justify-between gap-2"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm text-gray-900 leading-tight">
                    {item.name}
                  </p>
                  {item.notes && (
                    <p className="text-xs text-gray-500 italic leading-tight">
                      {item.notes}
                    </p>
                  )}
                </div>
                <span className="text-blue-600 font-bold text-sm flex-shrink-0">
                  {item.qty}
                  {item.unit ? ` ${item.unit}` : ""}
                </span>
              </div>
            ))}
          </div>

          {/* Footers */}
          {list.snapshot.footers.length > 0 && <div className="mt-4" />}
          {list.snapshot.footers.map((f, i) => (
            <p
              key={`f-${i}-${f.text}`}
              className={`text-center ${sizeClass[f.size] || "text-base"} ${f.bold ? "font-bold" : ""} mt-1`}
            >
              {f.text}
            </p>
          ))}
        </div>
      </div>

      {/* Action buttons (not printed) */}
      <div className="flex-shrink-0 border-t border-gray-200 px-4 py-3 flex gap-2 no-print">
        <button
          type="button"
          onClick={copyText}
          className="flex-1 border border-gray-300 rounded-lg py-2.5 text-sm flex items-center justify-center gap-2"
        >
          <CopyTextIcon /> {t("copy", lang)}
        </button>
        <button
          type="button"
          onClick={saveImage}
          className="flex-1 border border-gray-300 rounded-lg py-2.5 text-sm flex items-center justify-center gap-2"
        >
          <DownloadIcon size={16} /> {t("image", lang)}
        </button>
        <button
          type="button"
          onClick={handlePrint}
          className="flex-1 border border-gray-300 rounded-lg py-2.5 text-sm flex items-center justify-center gap-2"
        >
          <PrintIcon /> {t("print", lang)}
        </button>
      </div>

      {toast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-sm px-4 py-2 rounded-full z-50">
          {toast}
        </div>
      )}
    </div>
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ---- Wizard ----
type WizardStep = 1 | 2 | 3;
type SelectedItemMap = Record<string, { qty: string; notes: string }>;

function ListWizard({
  editList,
  onBack,
  onSaved,
}: {
  editList: SavedList | null;
  onBack: () => void;
  onSaved: (l: SavedList) => void;
}) {
  const { items, units, setLists, settings, setItems } = useApp();
  const lang = settings.language;
  const allLists = useApp().lists;

  const defaultName =
    editList?.name || `List ${allLists.filter((l) => !l.deleted).length + 1}`;
  const [step, setStep] = useState<WizardStep>(1);
  const [listName, setListName] = useState(defaultName);
  const [customFieldValues, setCustomFieldValues] = useState<
    Record<string, string>
  >(() => {
    if (editList) {
      const map: Record<string, string> = {};
      for (const f of editList.snapshot.customFieldValues) {
        map[f.label] = f.value;
      }
      return map;
    }
    return {};
  });
  const [selectedItems, setSelectedItems] = useState<SelectedItemMap>(() => {
    if (editList) {
      const map: SelectedItemMap = {};
      for (const i of editList.snapshot.items) {
        map[i.itemId] = { qty: i.qty, notes: i.notes };
      }
      return map;
    }
    return {};
  });
  const [itemSearch, setItemSearch] = useState("");
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickItem, setQuickItem] = useState({ name: "", unitId: "" });

  // Only show non-deleted items in the wizard item selector
  const activeItems = items.filter((i) => !i.deleted);

  const filteredItems = activeItems.filter((i) =>
    i.name.toLowerCase().includes(itemSearch.toLowerCase()),
  );
  const selectedCount = Object.keys(selectedItems).length;

  function toggleItem(itemId: string) {
    setSelectedItems((prev) => {
      if (prev[itemId]) {
        const next = { ...prev };
        delete next[itemId];
        return next;
      }
      const item = activeItems.find((i) => i.id === itemId);
      return {
        ...prev,
        [itemId]: {
          qty: item?.defaultQty || "1",
          notes: item?.defaultNotes || "",
        },
      };
    });
  }

  function updateItemField(
    itemId: string,
    field: "qty" | "notes",
    value: string,
  ) {
    setSelectedItems((prev) => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        qty: prev[itemId].qty,
        notes: prev[itemId].notes,
        [field]: value,
      },
    }));
  }

  function addQuickItem() {
    if (!quickItem.name.trim()) return;
    const id = genId();
    // Quick-add items append to bottom
    setItems((prev) => [
      ...prev,
      {
        id,
        name: quickItem.name.trim(),
        unitId: quickItem.unitId || null,
        defaultQty: "1",
        defaultNotes: "",
        createdAt: Date.now(),
      },
    ]);
    setSelectedItems((prev) => ({ ...prev, [id]: { qty: "1", notes: "" } }));
    setQuickItem({ name: "", unitId: "" });
    setShowQuickAdd(false);
  }

  function saveList() {
    const snap = {
      profile: settings.profile,
      customFieldValues: settings.customFields.map((f) => ({
        label: f.label,
        value: customFieldValues[f.label] || "",
      })),
      headers: settings.headers.map((h) => ({
        text: h.text,
        size: h.size,
        bold: h.bold,
      })),
      footers: settings.footers.map((h) => ({
        text: h.text,
        size: h.size,
        bold: h.bold,
      })),
      items: Object.entries(selectedItems).map(([itemId, vals]) => {
        // Use all items (including deleted) so previously selected deleted items still resolve
        const item = items.find((i) => i.id === itemId);
        const unit = item?.unitId
          ? units.find((u) => u.id === item.unitId)?.name || ""
          : "";
        return {
          itemId,
          name: item?.name || "",
          unit,
          qty: vals.qty,
          notes: vals.notes,
        };
      }),
    };
    if (editList) {
      const updated: SavedList = {
        ...editList,
        name: listName,
        snapshot: snap,
      };
      setLists((prev) => prev.map((l) => (l.id === editList.id ? updated : l)));
      onSaved(updated);
    } else {
      const newList: SavedList = {
        id: genId(),
        name: listName,
        createdAt: Date.now(),
        color: randomColor(),
        archived: false,
        deleted: false,
        deletedAt: null,
        snapshot: snap,
      };
      setLists((prev) => [newList, ...prev]);
      onSaved(newList);
    }
  }

  const unitName = (unitId: string | null) =>
    unitId ? units.find((u) => u.id === unitId)?.name || "" : "";

  const stepTitles = [
    t("listName", lang),
    t("selectItems", lang),
    t("preview", lang),
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Step header */}
      <div className="px-4 py-3 border-b border-gray-200 flex-shrink-0">
        <div className="flex items-center mb-2">
          <button type="button" onClick={onBack} className="mr-3 text-gray-600">
            <BackIcon />
          </button>
          <span className="font-semibold text-base">
            {stepTitles[step - 1]}
          </span>
          <span className="ml-auto text-gray-400 text-sm">
            {lang === "en" ? `Step ${step} of 3` : `चरण ${step} / 3`}
          </span>
        </div>
        {/* Progress bar */}
        <div className="flex gap-1.5">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`flex-1 h-1 rounded-full ${s <= step ? "bg-blue-600" : "bg-gray-200"}`}
            />
          ))}
        </div>
      </div>

      {/* Step 1 */}
      {step === 1 && (
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <label
            htmlFor="wizard-list-name"
            className="font-semibold block mb-2"
          >
            {t("listName", lang)}
          </label>
          <input
            id="wizard-list-name"
            value={listName}
            onChange={(e) => setListName(e.target.value)}
            className="w-full border-2 border-blue-500 rounded-lg px-3 py-2.5 text-sm outline-none mb-4"
          />
          {settings.customFields.length > 0 && (
            <>
              <p className="text-gray-400 text-sm mb-3">
                {t("optionalInfo", lang)}
              </p>
              {settings.customFields.map((f) => (
                <div key={f.id} className="mb-3">
                  <input
                    aria-label={f.label}
                    placeholder={f.label}
                    value={customFieldValues[f.label] || ""}
                    onChange={(e) =>
                      setCustomFieldValues((prev) => ({
                        ...prev,
                        [f.label]: e.target.value,
                      }))
                    }
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none"
                  />
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* Step 2 */}
      {step === 2 && (
        <div className="flex flex-col flex-1 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <div className="flex gap-2">
              <div className="flex-1 flex items-center border border-gray-300 rounded-lg px-3 py-2 gap-2">
                <SearchIcon />
                <input
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                  placeholder={t("searchItems", lang)}
                  className="flex-1 outline-none text-sm bg-transparent"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowQuickAdd((v) => !v)}
                className={`border rounded-lg px-3 py-2 text-lg font-medium ${
                  showQuickAdd
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-300"
                }`}
              >
                +
              </button>
            </div>
            <div className="flex items-center mt-2">
              <p className="text-gray-400 text-xs flex-1">
                {t("tapItemHint", lang)}
              </p>
              <span className="bg-blue-600 text-white text-xs rounded-full px-2.5 py-1">
                {selectedCount} {t("selected", lang)}
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {/* Quick add form */}
            {showQuickAdd && (
              <div className="mx-4 mt-3 p-3 bg-white border border-gray-300 rounded-xl shadow-sm">
                <p className="font-semibold text-sm mb-2">
                  {t("newItem", lang)}
                </p>
                <input
                  value={quickItem.name}
                  onChange={(e) =>
                    setQuickItem((q) => ({ ...q, name: e.target.value }))
                  }
                  placeholder={t("itemName", lang)}
                  className="w-full border-2 border-blue-500 rounded-lg px-3 py-2 text-sm outline-none mb-2"
                />
                <div className="flex gap-2 mb-2">
                  <select
                    value={quickItem.unitId}
                    onChange={(e) =>
                      setQuickItem((q) => ({ ...q, unitId: e.target.value }))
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
                    className="border border-gray-300 rounded-lg px-2.5 py-2 text-sm"
                  >
                    +
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={addQuickItem}
                    className="flex-1 bg-blue-400 text-white rounded-lg py-2 text-sm"
                  >
                    {t("addItem", lang)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQuickAdd(false)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  >
                    ×
                  </button>
                </div>
              </div>
            )}

            {filteredItems.map((item) => {
              const isSelected = !!selectedItems[item.id];
              const uName = unitName(item.unitId);
              return (
                <div
                  key={item.id}
                  className={`border-b border-gray-100 ${isSelected ? "bg-blue-50" : ""}`}
                >
                  <div
                    className="flex items-center px-4 py-3 cursor-pointer"
                    onClick={() => toggleItem(item.id)}
                    onKeyDown={(e) => e.key === "Enter" && toggleItem(item.id)}
                  >
                    <div
                      className={`w-5 h-5 rounded-full border-2 mr-3 flex items-center justify-center flex-shrink-0 ${
                        isSelected
                          ? "bg-blue-600 border-blue-600"
                          : "border-gray-300"
                      }`}
                    >
                      {isSelected && (
                        <svg
                          aria-hidden="true"
                          width="10"
                          height="10"
                          viewBox="0 0 12 12"
                          fill="white"
                        >
                          <polyline
                            points="2,7 5,10 10,3"
                            strokeWidth="2"
                            stroke="white"
                            fill="none"
                          />
                        </svg>
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-sm">{item.name}</p>
                      {uName && (
                        <p className="text-gray-500 text-xs">{uName}</p>
                      )}
                    </div>
                  </div>
                  {isSelected && (
                    <div className="px-12 pb-3 grid grid-cols-2 gap-2">
                      <div>
                        <input
                          aria-label={`${t("quantity", lang)}${uName ? ` (${uName})` : ""}`}
                          value={selectedItems[item.id].qty}
                          onChange={(e) =>
                            updateItemField(item.id, "qty", e.target.value)
                          }
                          className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm outline-none bg-white"
                        />
                      </div>
                      <div>
                        <input
                          aria-label={t("notes", lang)}
                          value={selectedItems[item.id].notes}
                          onChange={(e) =>
                            updateItemField(item.id, "notes", e.target.value)
                          }
                          className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm outline-none bg-white"
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 3 Preview */}
      {step === 3 && (
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <p className="font-bold text-lg">{listName}</p>
          <p className="text-gray-500 text-sm mb-3">
            {selectedCount} {t("selected", lang)}
          </p>
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            {Object.entries(selectedItems).map(([itemId, vals]) => {
              // Use all items (including deleted) so deleted items still show in preview
              const item = items.find((i) => i.id === itemId);
              if (!item) return null;
              const uName = unitName(item.unitId);
              return (
                <div
                  key={itemId}
                  className="flex items-start justify-between px-4 py-3 border-b border-gray-100 gap-2"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-gray-900">
                      {item.name}
                    </p>
                    {vals.notes && (
                      <p className="text-xs text-gray-500 italic">
                        {vals.notes}
                      </p>
                    )}
                  </div>
                  <span className="text-blue-600 font-bold text-sm flex-shrink-0">
                    {vals.qty}
                    {uName ? ` ${uName}` : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottom button */}
      <div className="flex-shrink-0 px-4 py-3 border-t border-gray-100">
        {step < 3 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s + 1) as WizardStep)}
            className="w-full bg-blue-600 text-white rounded-xl py-3.5 text-sm font-semibold"
          >
            {step === 2
              ? `${t("done", lang)} (${selectedCount} ${t("selected", lang)})`
              : t("next", lang)}
          </button>
        ) : (
          <button
            type="button"
            onClick={saveList}
            className="w-full bg-blue-600 text-white rounded-xl py-3.5 text-sm font-semibold"
          >
            {t("saveList", lang)}
          </button>
        )}
      </div>
    </div>
  );
}

// Icons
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
function EditIcon({ size = 22 }: { size?: number }) {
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
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}
function TrashIcon({ size = 22 }: { size?: number }) {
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
function CopyIcon({ size = 22 }: { size?: number }) {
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
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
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
function PinIcon() {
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
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}
function UnpinIcon() {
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
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}
function ArchiveIcon() {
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
      <polyline points="21 8 21 21 3 21 3 8" />
      <rect x="1" y="3" width="22" height="5" />
      <line x1="10" y1="12" x2="14" y2="12" />
    </svg>
  );
}
function CopyTextIcon() {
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
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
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
function PrintIcon() {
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
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}
