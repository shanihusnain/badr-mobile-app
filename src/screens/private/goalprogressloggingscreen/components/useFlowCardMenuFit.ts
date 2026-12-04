import { useCallback, useContext, useRef, useState } from "react";
import type { View } from "react-native";
import { FlowCardBoundsContext } from "./FlowCard";

/** Gap kept between the open menu's lower edge and the flow card's lower edge. */
export const FLOW_CARD_MENU_BOTTOM_GAP = 3;

/**
 * Keeps an absolutely-positioned dropdown menu inside its FlowCard: the menu's
 * max height is measured on open as `cardBottom − menuTop − gap`, so it never
 * runs across (or touches) the card's lower edge on any screen size. The card
 * height is a % of the screen, so a fixed row count can't guarantee this.
 *
 * Usage: put `menuRef` + `onMenuLayout` on the menu view, apply
 * `{ maxHeight: menuMaxHeight }`, let its inner ScrollView `flexShrink: 1`, and
 * keep the menu invisible until `isFitReady` so it never shows at full height first.
 */
export function useFlowCardMenuFit(isOpen: boolean) {
  const bounds = useContext(FlowCardBoundsContext);
  const menuRef = useRef<View>(null);
  const [menuMaxHeight, setMenuMaxHeight] = useState<number | null>(null);

  // Re-measure on every open (the card may have moved / keyboard, rotation):
  // reset when the menu closes, adjusting state during render (not in an effect).
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (prevIsOpen !== isOpen) {
    setPrevIsOpen(isOpen);
    if (!isOpen) setMenuMaxHeight(null);
  }

  const onMenuLayout = useCallback(() => {
    if (!bounds) return;
    menuRef.current?.measureInWindow((_x, menuTop) => {
      bounds.measureBottom((cardBottom) => {
        const next = Math.max(
          0,
          Math.floor(cardBottom - menuTop - FLOW_CARD_MENU_BOTTOM_GAP),
        );
        setMenuMaxHeight((prev) => (prev === next ? prev : next));
      });
    });
  }, [bounds]);

  return {
    menuRef,
    onMenuLayout,
    /** undefined = not inside a FlowCard (no cap) or not measured yet. */
    menuMaxHeight: menuMaxHeight ?? undefined,
    /** False only while inside a FlowCard and the first measurement is pending. */
    isFitReady: !bounds || menuMaxHeight != null,
  };
}
