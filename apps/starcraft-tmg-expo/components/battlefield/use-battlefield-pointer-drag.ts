import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { Platform } from "react-native";

type Position = { x: number; y: number; width: number; height: number };
type DragHandlers = {
  start: (position: Position) => boolean;
  move: (position: Position) => void;
  end: (position: Position | null) => void;
};

export function useBattlefieldPointerDrag(ref: RefObject<unknown>, enabled: boolean, handlers: DragHandlers) {
  const current = useRef(handlers);
  useLayoutEffect(() => { current.current = handlers; }, [handlers]);

  useEffect(() => {
    if (Platform.OS !== "web" || !enabled) return;
    const node = ref.current as HTMLElement | null;
    if (!node?.addEventListener) return;

    let pointerId: number | null = null;
    let swallowClick = false;
    const previousTouchAction = node.style.touchAction;
    node.style.touchAction = "none";
    const position = (event: PointerEvent): Position => {
      const box = (node.querySelector("svg") ?? node).getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top, width: box.width, height: box.height };
    };
    const start = (event: PointerEvent) => {
      if (pointerId !== null || event.button !== 0 || !event.isPrimary) return;
      swallowClick = false;
      if (!current.current.start(position(event))) return;
      pointerId = event.pointerId;
      swallowClick = true;
      // Keep window tracking even if the browser drops capture during the drag.
      try { node.setPointerCapture(event.pointerId); } catch { /* Window listeners cover this gesture. */ }
      event.preventDefault();
      event.stopPropagation();
    };
    const cancel = () => {
      if (pointerId === null) return;
      pointerId = null;
      current.current.end(null);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      if (event.pointerType === "mouse" && event.buttons === 0) cancel();
      else current.current.move(position(event));
    };
    const end = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      pointerId = null;
      current.current.end(event.type === "pointerup" ? position(event) : null);
      event.stopPropagation();
    };
    const click = (event: MouseEvent) => {
      if (!swallowClick) return;
      swallowClick = false;
      event.preventDefault();
      event.stopPropagation();
    };
    node.addEventListener("pointerdown", start, true);
    window.addEventListener("pointermove", move, true);
    window.addEventListener("pointerup", end, true);
    window.addEventListener("pointercancel", end, true);
    window.addEventListener("blur", cancel);
    node.addEventListener("click", click, true);
    return () => {
      node.removeEventListener("pointerdown", start, true);
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("pointerup", end, true);
      window.removeEventListener("pointercancel", end, true);
      window.removeEventListener("blur", cancel);
      node.removeEventListener("click", click, true);
      node.style.touchAction = previousTouchAction;
      cancel();
    };
  }, [ref, enabled]);
}
