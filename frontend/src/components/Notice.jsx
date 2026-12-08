import { useEffect, useState } from "react";
import { CheckIcon, CloseIcon } from "./icons";

// Reads a one-time message passed through navigate(..., { state: { notice } }),
// clears it from history so a refresh doesn't show it again, and auto-hides it.
export function useFlashNotice(location) {
  const [notice, setNotice] = useState(location.state?.notice || "");

  useEffect(() => {
    if (location.state?.notice) {
      window.history.replaceState({ ...window.history.state, usr: null }, "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(""), 4500);
    return () => clearTimeout(t);
  }, [notice]);

  return [notice, () => setNotice("")];
}

export default function Notice({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="mb-5 flex items-center gap-3 rounded-xl border border-[#BFE3CD] bg-ok-tint px-4 py-3 text-[15px] text-ok motion-safe:animate-fade"
    >
      <CheckIcon size={18} className="shrink-0" />
      <span className="flex-1 font-medium">{message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="rounded-md p-1 hover:bg-black/5"
      >
        <CloseIcon size={16} />
      </button>
    </div>
  );
}
