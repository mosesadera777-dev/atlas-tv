/** Atlas Radio uses the same name, so the choice made there counts here too, and the other way round. */
export const THEME_KEY = "atlas-theme";

/**
 * Runs in <head> before the first paint, so there is no flash of the wrong theme. And once more when the Back button
 * brings a page back the way it was left, because the choice may have changed on the radio since.
 */
export const displayScript = `(function(){function a(){try{var t=localStorage.getItem("${THEME_KEY}");document.documentElement.classList.toggle("dark",t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))}catch(_){}}a();addEventListener("pageshow",function(e){if(e.persisted)a()})})();`;
