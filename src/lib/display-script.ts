export const THEME_KEY = "atlas-tv-theme";

/** Runs in <head> before the first paint, so there is no flash of the wrong theme. */
export const displayScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");document.documentElement.classList.toggle("dark",t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))}catch(_){}})();`;
