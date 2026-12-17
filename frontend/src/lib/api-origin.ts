/** Browser uses this host + backend port so VPS admin does not call localhost. */
export function apiOrigin() {
  if (typeof window !== "undefined") {
    const { protocol, hostname } = window.location;
    if (hostname !== "localhost" && hostname !== "127.0.0.1") {
      return `${protocol}//${hostname}:9009`;
    }
  }
  return process.env.NEXT_PUBLIC_API_ORIGIN || "http://localhost:9009";
}

export function apiBaseUrl() {
  return `${apiOrigin()}/api`;
}
