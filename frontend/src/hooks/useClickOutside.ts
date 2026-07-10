import { useEffect, type RefObject } from "react";

export function useClickOutside(
  refs: RefObject<HTMLElement | null> | RefObject<HTMLElement | null>[],
  handler: () => void
) {
  useEffect(() => {
    const refArray = Array.isArray(refs) ? refs : [refs];
    const handleClick = (e: MouseEvent) => {
      const clickedOutside = refArray.every(
        (ref) => !ref.current || !ref.current.contains(e.target as Node)
      );
      if (clickedOutside) handler();
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [refs, handler]);
}
