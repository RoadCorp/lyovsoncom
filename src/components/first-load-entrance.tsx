"use client";

import { useEffect } from "react";

const ENTERED_ATTRIBUTE = "data-entered";
const SESSION_KEY = "lyovson:entered";
const ENTRANCE_ANIMATION = "entrance-rise";

/**
 * Runs before first paint (layout.tsx inlines it in <head>): a full page
 * load later in the same visit starts out entered, so the cards rise in
 * once per session, not on every reload.
 */
export const ENTERED_SESSION_SCRIPT = `try{if(sessionStorage.getItem(${JSON.stringify(SESSION_KEY)}))document.documentElement.setAttribute(${JSON.stringify(ENTERED_ATTRIBUTE)},"")}catch(e){}`;

/**
 * The first cards rise in on a visit's first full page load
 * (transitions.css scopes the animation to `:root:not([data-entered])`).
 * Once their animations finish, mark the document and the session as
 * entered, so cards that arrive later by client navigation, or on a
 * reload, don't animate again.
 */
export function FirstLoadEntrance() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.hasAttribute(ENTERED_ATTRIBUTE)) {
      return;
    }
    let active = true;
    const entrances = document
      .getAnimations()
      .filter(
        (animation) =>
          animation instanceof CSSAnimation &&
          animation.animationName === ENTRANCE_ANIMATION
      );
    Promise.allSettled(entrances.map((animation) => animation.finished)).then(
      () => {
        if (!active) {
          return;
        }
        root.setAttribute(ENTERED_ATTRIBUTE, "");
        try {
          sessionStorage.setItem(SESSION_KEY, "1");
        } catch {
          // Storage can be unavailable (private modes); the attribute still
          // stops this page's later cards from animating.
        }
      }
    );
    return () => {
      active = false;
    };
  }, []);

  return null;
}
