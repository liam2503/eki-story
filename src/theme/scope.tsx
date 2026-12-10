import React, { createContext, useContext, type ReactNode } from "react";
import type { StyleArea } from "./original";

const Context = createContext<StyleArea>("root");
export function StyleScope({
  area,
  children,
}: {
  area: StyleArea;
  children: ReactNode;
}) {
  return <Context.Provider value={area}>{children}</Context.Provider>;
}
export const useStyleArea = () => useContext(Context);
