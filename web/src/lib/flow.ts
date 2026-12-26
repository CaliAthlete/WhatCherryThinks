export type RelationshipCategory =
  | "Romantic"
  | "Friends group"
  | "Any friend"
  | "Family"
  | "Work / team"
  | "Other";

export type ChatSource = "whatsapp" | "instagram";

export type FlowState = {
  relationship?: RelationshipCategory;
  source?: ChatSource;
  me?: string;
};

const KEY = "wct-flow";
const DATA_KEY = "wct-flow-data";
let memoryData: unknown = null;

export function readFlow(): FlowState {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as FlowState) : {};
  } catch {
    return {};
  }
}

export function patchFlow(patch: Partial<FlowState>): FlowState {
  const next = { ...readFlow(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function clearFlow() {
  memoryData = null;
  try {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(DATA_KEY);
  } catch {}
}

export function saveFlowData(data: unknown) {
  memoryData = data;
  try {
    sessionStorage.setItem(DATA_KEY, JSON.stringify(data));
  } catch {
    // too large for sessionStorage; memory fallback still holds for this tab session
  }
}

export function readFlowData<T>(): T | null {
  if (typeof window === "undefined") return null;
  if (memoryData) return memoryData as T;
  try {
    const raw = sessionStorage.getItem(DATA_KEY);
    if (raw) {
      memoryData = JSON.parse(raw);
      return memoryData as T;
    }
  } catch {}
  return null;
}
