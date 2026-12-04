/**
 * SAFE LINK ADDRESSES (the second attack on the new look's core round). An address a site, or a package's data, hands to a
 * part of core goes onto the page as a link only when `safeHref` allows it: an address that is relative, or starts with
 * `https:`, `http:` or `#`. Anything else (`javascript:`, `data:`, `vbscript:`, `file:`, a protocol-relative `//host`,
 * a backslash form) is refused, and the part draws no link. Control characters and spaces a browser would skip over before
 * a scheme (`java\nscript:`) are looked through, so they cannot hide one.
 */

/** The address, trimmed, when it is safe to put on a link; otherwise null. */
export function safeHref(href: string | null | undefined): string | null {
  if (typeof href !== "string") return null;
  const trimmed = href.trim();
  if (trimmed === "") return null;
  // What a browser reads: it drops tabs, new lines and other control characters from a URL before it looks for a scheme.
  // eslint-disable-next-line no-control-regex
  const seen = trimmed.replace(/[\u0000- \u007f-\u009f]/g, "").toLowerCase();
  if (seen.startsWith("#")) return trimmed;
  if (seen.startsWith("//") || seen.startsWith("\\") || seen.startsWith("/\\")) return null;
  const scheme = /^([a-z][a-z0-9+.-]*):/.exec(seen)?.[1];
  if (scheme !== undefined) return scheme === "https" || scheme === "http" ? trimmed : null;
  return trimmed;
}
