export interface LoopbackRequestInit extends RequestInit {
  targetAddressSpace?: "loopback" | "local" | "public";
}

export const safeFetch: typeof fetch = (...args) => globalThis.fetch(...args);

export function bindFetch(customFetch?: typeof fetch): typeof fetch {
  if (typeof customFetch === "function") {
    return customFetch.bind(globalThis);
  }
  return (...args) => globalThis.fetch(...args);
}
