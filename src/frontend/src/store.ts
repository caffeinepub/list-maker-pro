import { useCallback, useEffect, useState } from "react";

export type Unit = {
  id: string;
  name: string;
  createdAt: number;
  deleted?: boolean;
  deletedAt?: number | null;
};
export type Item = {
  id: string;
  name: string;
  unitId: string | null;
  defaultQty: string;
  defaultNotes: string;
  createdAt: number;
  deleted?: boolean;
  deletedAt?: number | null;
};
export type CustomField = { id: string; label: string };
export type HeaderFooter = {
  id: string;
  text: string;
  size: "xs" | "sm" | "md" | "lg" | "xl";
  bold: boolean;
  order: number;
};
export type Profile = { name: string; mobile: string; address: string };
export type Settings = {
  language: "en" | "hi";
  profile: Profile;
  customFields: CustomField[];
  headers: HeaderFooter[];
  footers: HeaderFooter[];
};
export type ListItem = {
  itemId: string;
  name: string;
  unit: string;
  qty: string;
  notes: string;
};
export type SavedList = {
  id: string;
  name: string;
  createdAt: number;
  color: string;
  archived: boolean;
  deleted: boolean;
  deletedAt: number | null;
  snapshot: {
    profile: Profile;
    customFieldValues: { label: string; value: string }[];
    headers: { text: string; size: string; bold: boolean }[];
    footers: { text: string; size: string; bold: boolean }[];
    items: ListItem[];
  };
};

const COLORS = [
  "#e74c3c",
  "#3498db",
  "#2ecc71",
  "#9b59b6",
  "#f39c12",
  "#1abc9c",
  "#e67e22",
  "#e91e63",
];
export const randomColor = () =>
  COLORS[Math.floor(Math.random() * COLORS.length)];

function load<T>(key: string, def: T): T {
  try {
    const s = localStorage.getItem(key);
    return s ? JSON.parse(s) : def;
  } catch {
    return def;
  }
}
function save<T>(key: string, val: T) {
  localStorage.setItem(key, JSON.stringify(val));
}

const DEFAULT_SETTINGS: Settings = {
  language: "en",
  profile: { name: "", mobile: "", address: "" },
  customFields: [],
  headers: [],
  footers: [],
};

const THIRTY_DAYS = 30 * 86400000;

export function useStore() {
  const [units, setUnitsState] = useState<Unit[]>(() => {
    const data = load<Unit[]>("lmp_units", []);
    // Purge units deleted more than 30 days ago
    return data.filter(
      (u) =>
        !u.deleted || !u.deletedAt || Date.now() - u.deletedAt < THIRTY_DAYS,
    );
  });
  const [items, setItemsState] = useState<Item[]>(() => {
    const data = load<Item[]>("lmp_items", []);
    // Purge items deleted more than 30 days ago
    return data.filter(
      (i) =>
        !i.deleted || !i.deletedAt || Date.now() - i.deletedAt < THIRTY_DAYS,
    );
  });
  const [lists, setListsState] = useState<SavedList[]>(() =>
    load("lmp_lists", []),
  );
  const [settings, setSettingsState] = useState<Settings>(() =>
    load("lmp_settings", DEFAULT_SETTINGS),
  );

  const setUnits = useCallback((fn: (prev: Unit[]) => Unit[]) => {
    setUnitsState((prev) => {
      const next = fn(prev);
      save("lmp_units", next);
      return next;
    });
  }, []);
  const setItems = useCallback((fn: (prev: Item[]) => Item[]) => {
    setItemsState((prev) => {
      const next = fn(prev);
      save("lmp_items", next);
      return next;
    });
  }, []);
  const setLists = useCallback((fn: (prev: SavedList[]) => SavedList[]) => {
    setListsState((prev) => {
      const next = fn(prev);
      save("lmp_lists", next);
      return next;
    });
  }, []);
  const setSettings = useCallback((fn: (prev: Settings) => Settings) => {
    setSettingsState((prev) => {
      const next = fn(prev);
      save("lmp_settings", next);
      return next;
    });
  }, []);

  // Soft delete
  const deleteItem = useCallback((id: string) => {
    setItemsState((prev) => {
      const next = prev.map((i) =>
        i.id === id ? { ...i, deleted: true, deletedAt: Date.now() } : i,
      );
      save("lmp_items", next);
      return next;
    });
  }, []);

  const deleteUnit = useCallback((id: string) => {
    setUnitsState((prev) => {
      const next = prev.map((u) =>
        u.id === id ? { ...u, deleted: true, deletedAt: Date.now() } : u,
      );
      save("lmp_units", next);
      return next;
    });
  }, []);

  const restoreItem = useCallback((id: string) => {
    setItemsState((prev) => {
      const next = prev.map((i) =>
        i.id === id ? { ...i, deleted: false, deletedAt: null } : i,
      );
      save("lmp_items", next);
      return next;
    });
  }, []);

  const restoreUnit = useCallback((id: string) => {
    setUnitsState((prev) => {
      const next = prev.map((u) =>
        u.id === id ? { ...u, deleted: false, deletedAt: null } : u,
      );
      save("lmp_units", next);
      return next;
    });
  }, []);

  const permanentDeleteItem = useCallback((id: string) => {
    setItemsState((prev) => {
      const next = prev.filter((i) => i.id !== id);
      save("lmp_items", next);
      return next;
    });
  }, []);

  const permanentDeleteUnit = useCallback((id: string) => {
    setUnitsState((prev) => {
      const next = prev.filter((u) => u.id !== id);
      save("lmp_units", next);
      return next;
    });
  }, []);

  return {
    units,
    setUnits,
    items,
    setItems,
    lists,
    setLists,
    settings,
    setSettings,
    deleteItem,
    deleteUnit,
    restoreItem,
    restoreUnit,
    permanentDeleteItem,
    permanentDeleteUnit,
  };
}

export function genId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
