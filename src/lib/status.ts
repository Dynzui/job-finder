"use client";
import { useSyncExternalStore } from "react";
import type { Status } from "./types";

// Application statuses live in this browser's localStorage: free, private, no database.
const KEY = "job-finder:statuses";
type Map = Record<string, { status: Status; at: string }>;

const listeners = new Set<() => void>();
let cache: Map | null = null;
const EMPTY: Map = {};

function read(): Map {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    cache = {};
  }
  return cache!;
}

export function setStatus(id: string, status: Status) {
  const next = { ...read() };
  if (status === "new") delete next[id];
  else next[id] = { status, at: new Date().toISOString() };
  cache = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useStatuses(): Map {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useStatus(id: string): Status {
  return useStatuses()[id]?.status ?? "new";
}
