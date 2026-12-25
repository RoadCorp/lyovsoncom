/** "page" on the link's own page, "true" anywhere inside its section. */
export function currentFor(href: string, pathname: string) {
  if (pathname === href) {
    return "page";
  }
  return href !== "/" && pathname.startsWith(`${href}/`) ? "true" : undefined;
}
