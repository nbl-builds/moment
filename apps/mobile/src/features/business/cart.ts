import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import type { DraftVisit } from '@/features/booking/draft';
import { AUTH_BYPASS } from '@/lib/auth-bypass';

// Cart (v2 1995:3492): one draft per provider, saved on the device so it
// survives restarts. A draft is the services picked on the business page and,
// once one was picked on Confirm booking, the chosen time. Nothing is held:
// Checkout checks the time is still free (decided 2026-12-03). Cleared once booked.

export interface CartDraft {
  services: string[];
  /** The time picked on Confirm booking; null until then, and again after the services change. */
  visit: DraftVisit | null;
}

const STORAGE_KEY = 'moment.service-carts.v2';
/** Before v2 a cart was only its service ids. */
const OLD_STORAGE_KEY = 'moment.service-carts.v1';

/** Dev auth bypass: a Saffron Spa cart on first run so the Cart screen has something in it. */
const DEV_DEMO_CART: Record<string, CartDraft> = {
  '00000000-0000-4000-b000-000000000002': {
    services: ['00000000-0000-4000-e000-000000000049', '00000000-0000-4000-e000-000000000050'],
    visit: null,
  },
};

let carts = new Map<string, CartDraft>();
let hydrated = false;
const listeners = new Set<() => void>();
const EMPTY: string[] = [];

const emit = () => listeners.forEach((l) => l());

function persist() {
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(carts))).catch(() => undefined);
}

function parse(raw: string | null, old: string | null): Record<string, CartDraft> | null {
  if (raw) return JSON.parse(raw) as Record<string, CartDraft>;
  if (old) {
    const ids = JSON.parse(old) as Record<string, string[]>;
    return Object.fromEntries(Object.entries(ids).map(([id, services]) => [id, { services, visit: null }]));
  }
  return null;
}

const isDraft = (d: unknown): d is CartDraft =>
  typeof d === 'object' && d !== null && Array.isArray((d as CartDraft).services) && (d as CartDraft).services.length > 0;

/** Loads saved carts once per app start. Changes made before it finishes win. */
async function hydrate() {
  if (hydrated) return;
  hydrated = true;
  try {
    const [raw, old] = await Promise.all([AsyncStorage.getItem(STORAGE_KEY), AsyncStorage.getItem(OLD_STORAGE_KEY)]);
    const saved = parse(raw, old) ?? (AUTH_BYPASS ? DEV_DEMO_CART : {});
    const merged = new Map(Object.entries(saved).filter((e): e is [string, CartDraft] => isDraft(e[1])));
    for (const [id, draft] of carts) merged.set(id, draft);
    carts = merged;
    if (!raw) {
      persist();
      AsyncStorage.removeItem(OLD_STORAGE_KEY).catch(() => undefined);
    }
    emit();
  } catch {
    // A broken saved value: start empty.
  }
}

function set(businessId: string, draft: CartDraft | null) {
  carts = new Map(carts);
  if (draft && draft.services.length) carts.set(businessId, draft);
  else carts.delete(businessId);
  persist();
  emit();
}

const sameServices = (a: string[], b: string[]) => a.length === b.length && a.every((id) => b.includes(id));

export const serviceCart = {
  /** The service ids picked at a business. */
  get: (businessId: string) => carts.get(businessId)?.services ?? EMPTY,
  draft: (businessId: string) => carts.get(businessId) ?? null,
  /** Business ids with a cart, most recently changed last. */
  businessIds: () => [...carts.keys()],
  toggle(businessId: string, serviceId: string) {
    const current = carts.get(businessId)?.services ?? [];
    const next = current.includes(serviceId) ? current.filter((id) => id !== serviceId) : [...current, serviceId];
    // The saved time was for the old services: pick again on Confirm.
    set(businessId, { services: next, visit: null });
  },
  /**
   * Keeps the time picked on Confirm booking with the cart, when the checkout
   * is for exactly the cart's services. Doesn't move the cart in the list.
   */
  saveVisit(businessId: string, serviceIds: string[], visit: DraftVisit | null) {
    const current = carts.get(businessId);
    if (!current || !sameServices(current.services, serviceIds)) return;
    if (current.visit?.startsAt === visit?.startsAt) return;
    carts = new Map([...carts].map(([id, d]) => [id, id === businessId ? { ...d, visit } : d]));
    persist();
    emit();
  },
  clear(businessId: string) {
    if (!carts.has(businessId)) return;
    set(businessId, null);
  },
  subscribe(listener: () => void) {
    void hydrate();
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/** The selected service ids for a business (re-renders on change). */
export function useServiceCart(businessId: string | undefined) {
  return useSyncExternalStore(serviceCart.subscribe, () => (businessId ? serviceCart.get(businessId) : EMPTY));
}

/** All carts as a map of business id -> draft (Cart screen, header badge). */
export function useServiceCarts() {
  return useSyncExternalStore(serviceCart.subscribe, () => carts);
}
