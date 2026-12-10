/** App-wide convention: keep scrolling enabled but never draw scroll indicators. */
export const hiddenScrollIndicators = {
  showsVerticalScrollIndicator: false,
  showsHorizontalScrollIndicator: false,
} as const;

// Also covers browser-native inputs, nested DOM scroll containers and document overflow.
export const hiddenScrollbarCss = `
* { scrollbar-width: none !important; -ms-overflow-style: none !important; }
*::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
`;
