"use client";

import {useEffect} from "react";
import {legacyLabDestination} from "./legacyNavigation";

export function HomeBookmarks() {
  useEffect(() => {
    function restore() {
      const {hash} = location;
      if (hash === "#roadmap" || /^#concept-\d+$/.test(hash)) {
        location.replace("/roadmap" + (hash === "#roadmap" ? "" : hash));
      } else if (/^#(level-[0-5]|labs|intermediate|beginner|library|cases|previews|archive)$/.test(hash)) {
        location.replace(legacyLabDestination(hash));
      }
    }
    restore();
    window.addEventListener("hashchange", restore);
    return () => window.removeEventListener("hashchange", restore);
  }, []);
  return null;
}
