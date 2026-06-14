/** Validates post-auth redirect paths. Prevents open redirects. */
export function safeRedirect(path: string | null): string {
  if (!path) return "/dashboard";
  if (!path.startsWith("/") || path.startsWith("//")) return "/dashboard";
  if (/^\/(jobs|dashboard|profile|admin)/.test(path)) return path;
  return "/dashboard";
}

export function saveAuthRedirect(path?: string) {
  const target = path ?? window.location.pathname + window.location.search;
  sessionStorage.setItem("mb_auth_redirect", target);
}
