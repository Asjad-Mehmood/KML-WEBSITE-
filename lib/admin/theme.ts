// Admin's light or dark mode, remembered on this device; the first time it follows the computer's
// setting. Kept free of client code: the root layout puts the script in <head>.
export const ADMIN_THEME_KEY = "kml.admin.theme";

/** Run before an admin page shows, so a light-mode admin never sees it flash dark */
export const ADMIN_THEME_SCRIPT = `try{var t=localStorage.getItem("${ADMIN_THEME_KEY}");if(t==="light"||(!t&&matchMedia("(prefers-color-scheme: light)").matches))document.documentElement.classList.add("admin-light")}catch(e){}`;
