import type { SyntheticEvent } from "react";

export function closeDialog(dialog: HTMLDialogElement | null) {
  if (!dialog?.open || dialog.dataset.closing === "true") return;
  if (document.documentElement.dataset.reduced === "true" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    dialog.close();
    return;
  }
  dialog.dataset.closing = "true";
  const finish = () => {
    clearTimeout(timer);
    dialog.removeEventListener("transitionend", transitioned);
    if (dialog.open) dialog.close();
    delete dialog.dataset.closing;
  };
  const transitioned = (event: TransitionEvent) => {
    if (event.target === dialog && event.propertyName === "opacity" && !event.pseudoElement) finish();
  };
  const timer = setTimeout(finish, 350);
  dialog.addEventListener("transitionend", transitioned);
}

export function cancelDialog(event: SyntheticEvent<HTMLDialogElement>) {
  event.preventDefault();
  closeDialog(event.currentTarget);
}
