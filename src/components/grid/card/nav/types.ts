export type MenuModeType = "hero" | "search" | "menu";
export type ManualMenuMode = Exclude<MenuModeType, "search">;

export interface NavRouteContext {
  mode: "global" | "person";
  username: string | null;
}

/** The tile grid a compact nav's toggle opens. */
export const NAV_PANEL_ID = "nav-panel";
