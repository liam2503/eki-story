import { hiddenScrollbarCss } from "./scrollbars";
import { rootSize, neutral, type Language } from "./original";

// Browser-only counterpart to style.css's html/body global rules.
// SafeAreaView still owns insets; no extra body padding is added.
export function syncDocumentTheme(lang: Language, dark: boolean): void {
  if (typeof document === "undefined") return;
  if (!document.getElementById("eki-hidden-scrollbars")) {
    const style = document.createElement("style");
    style.id = "eki-hidden-scrollbars";
    style.textContent = hiddenScrollbarCss;
    document.head.appendChild(style);
  }
  document.documentElement.lang = lang;
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.fontSize = rootSize(lang) + "px";
  document.body.style.overscrollBehaviorY = "contain";
  document.body.style.backgroundColor = dark
    ? neutral.slate900
    : neutral.bodyLight;
}
