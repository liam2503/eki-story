export type DialogRequest = {
  message: string;
  title?: string;
  confirm?: () => void | Promise<unknown>;
  confirmLabel?: string;
  icon?: "trash" | "warning";
};
let listener: ((dialog: DialogRequest) => void) | undefined;
export function subscribeDialogs(next: (dialog: DialogRequest) => void) {
  listener = next;
  return () => {
    if (listener === next) listener = undefined;
  };
}
export function requestDialog(dialog: DialogRequest) {
  if (!listener) return false;
  listener(dialog);
  return true;
}
