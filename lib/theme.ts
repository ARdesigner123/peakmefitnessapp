// Client-side theme helpers. Light is the default; the choice is also saved to the account.
export type Theme = "light" | "dark";
export const THEME_KEY = "peakme-theme";

export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* private mode */
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#09090c" : "#f2f3f7");
}

/** Runs before first paint (inlined in <head>) so the page never flashes the wrong theme. */
export const MOTION_KEY = "peakme-reduce-motion";

export function applyReducedMotion(on: boolean) {
  document.documentElement.classList.toggle("reduce-motion", on);
  try {
    localStorage.setItem(MOTION_KEY, on ? "1" : "0");
  } catch {
    /* private mode */
  }
}

export const themeBootScript = `try{var d=document.documentElement;if(localStorage.getItem("${THEME_KEY}")==="dark")d.classList.add("dark");if(localStorage.getItem("${MOTION_KEY}")==="1")d.classList.add("reduce-motion")}catch(e){}`;
