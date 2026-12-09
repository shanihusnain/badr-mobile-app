import React, {
  createContext,
  forwardRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
  useBottomSheetInternal,
} from "@gorhom/bottom-sheet";
import { runOnJS, useAnimatedReaction } from "react-native-reanimated";
import type { BottomSheetDefaultBackdropProps } from "@gorhom/bottom-sheet/lib/typescript/components/bottomSheetBackdrop/types";
import type { BottomSheetFooterProps } from "@gorhom/bottom-sheet/lib/typescript/components/bottomSheetFooter/types";
import { Colors } from "@/constants/theme";
import { ms } from "@/src/utils/responsive";

type Props = {
  children: React.ReactNode;
  snapPoints?: (string | number)[];
  onClose?: () => void;
  onChange?: (index: number) => void;
  /** When false, children render directly (e.g. BottomSheetFlatList). Default: true */
  scrollable?: boolean;
  footerComponent?: React.FC<BottomSheetFooterProps>;
  bgColor?: string;
  /** Top corner radius of the sheet. Default: 24 */
  borderRadius?: number;
  /** Extra top padding under the sheet edge so the grey handle sits lower. */
  handleTopInset?: number;
};

/**
 * Height of the sheet body the user can actually see at the snap point it has
 * settled on: from below the drag handle down to the container's bottom edge
 * (the top of the tab bar — the tab bar is never counted). Children center
 * content in it. 0 until the sheet has settled open.
 */
export const BottomSheetViewportHeightContext = createContext(0);

/**
 * Publishes the visible body height. Must render inside <BottomSheet>.
 * Updates only when the sheet settles on a snap point (integer index), not on
 * every drag frame, so children don't re-render while the sheet moves.
 */
function SheetVisibleHeightProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { animatedIndex, animatedPosition, animatedLayoutState } =
    useBottomSheetInternal();
  const [visibleHeight, setVisibleHeight] = useState(0);

  useAnimatedReaction(
    () => {
      const index = animatedIndex.value;
      if (index < 0 || Math.abs(index - Math.round(index)) > 0.001) return -1;
      const { containerHeight, handleHeight } = animatedLayoutState.value;
      return Math.round(
        containerHeight - animatedPosition.value - handleHeight,
      );
    },
    (next, prev) => {
      if (next > 0 && next !== prev) runOnJS(setVisibleHeight)(next);
    },
  );

  return (
    <BottomSheetViewportHeightContext.Provider value={visibleHeight}>
      {children}
    </BottomSheetViewportHeightContext.Provider>
  );
}

/** Bottom padding of the scroll content (`styles.content.paddingBottom`). */
export const BOTTOM_SHEET_CONTENT_PADDING_BOTTOM = ms(40);

function parseSnapRatio(snap: string | number, screenHeight: number): number {
  if (typeof snap === "number") {
    return snap / screenHeight;
  }
  const percentMatch = /^(\d+(?:\.\d+)?)%$/.exec(snap);
  if (percentMatch) return Number(percentMatch[1]) / 100;
  const asNumber = Number(snap);
  return Number.isFinite(asNumber) ? asNumber / screenHeight : 0.8;
}

export const BottomSheetWrapper = forwardRef<BottomSheet, Props>(
  function BottomSheetWrapper(
    {
      children,
      snapPoints,
      onClose,
      onChange,
      scrollable = true,
      footerComponent,
      bgColor,
      borderRadius = ms(24),
      handleTopInset = 0,
    },
    ref,
  ) {
    const sheetRef = useRef<BottomSheet>(null);
    const { height: screenHeight } = useWindowDimensions();
    // Closed sheets still mount a full-screen absolute container. On some
    // Android OEMs (MIUI) that layer eats all touches unless we disable it.
    const [sheetIndex, setSheetIndex] = useState(-1);

    const resolvedSnapPoints = useMemo(
      () => snapPoints ?? ["80%"],
      [snapPoints],
    );

    /** Prefer the snap closest to 80% so `.expand()` opens at that height. */
    const openSnapIndex = useMemo(() => {
      let bestIndex = 0;
      let bestDelta = Number.POSITIVE_INFINITY;
      resolvedSnapPoints.forEach((snap, index) => {
        const delta = Math.abs(parseSnapRatio(snap, screenHeight) - 0.8);
        if (delta < bestDelta) {
          bestDelta = delta;
          bestIndex = index;
        }
      });
      return bestIndex;
    }, [resolvedSnapPoints, screenHeight]);

    const contentMinHeight = useMemo(() => {
      const openSnap = resolvedSnapPoints[openSnapIndex] ?? "80%";
      const ratio = parseSnapRatio(openSnap, screenHeight);
      return screenHeight * ratio - ms(24);
    }, [openSnapIndex, resolvedSnapPoints, screenHeight]);

    const scrollContentStyle = useMemo(
      () => [styles.content, { minHeight: contentMinHeight }],
      [contentMinHeight],
    );

    const sheetBackgroundStyle = useMemo(
      () => [
        styles.sheetBackground,
        bgColor ? { backgroundColor: bgColor } : null,
        {
          borderTopLeftRadius: borderRadius,
          borderTopRightRadius: borderRadius,
        },
      ],
      [bgColor, borderRadius],
    );

    const handleContainerStyle = useMemo(
      () => [
        styles.handleContainer,
        handleTopInset > 0 ? { paddingTop: handleTopInset } : null,
      ],
      [handleTopInset],
    );

    const containerStyle = useMemo(
      () => ({
        // Closed sheets still mount a full-screen absolute container. On some
        // Android OEMs (MIUI) that layer eats all touches unless we disable it.
        pointerEvents: sheetIndex >= 0 ? ("auto" as const) : ("none" as const),
        // Only elevate while open. A permanent high zIndex made closed sheets
        // paint over logging UI (and look like they auto-opened on entry).
        zIndex: sheetIndex >= 0 ? 1000 : 0,
        elevation: sheetIndex >= 0 ? 1000 : 0,
        // Hide closed sheets entirely so footers (e.g. red DELETE) never
        // ghost-paint at the bottom of the screen on some devices.
        opacity: sheetIndex >= 0 ? 1 : 0,
      }),
      [sheetIndex],
    );

    useImperativeHandle(
      ref,
      () =>
        new Proxy({} as BottomSheet, {
          get(_, prop) {
            if (prop === "expand") {
              return () => {
                // Enable hit-testing before snap so MIUI doesn't keep the
                // closed `pointerEvents: 'none'` layer through open.
                setSheetIndex(openSnapIndex);
                sheetRef.current?.snapToIndex(openSnapIndex);
              };
            }
            if (prop === "close") {
              return () => {
                setSheetIndex(-1);
                sheetRef.current?.close();
              };
            }
            const sheet = sheetRef.current as BottomSheet | null;
            if (!sheet) return undefined;
            const value = (sheet as any)[prop];
            return typeof value === "function" ? value.bind(sheet) : value;
          },
        }),
      [openSnapIndex],
    );

    // gorhom renders the backdrop OUTSIDE `containerStyle`, so the closed-sheet
    // `pointerEvents: 'none'` above never reaches it. The backdrop only turns
    // touch-through once `animatedIndex <= -1`; after a pan-down close on
    // Android it can settle a hair above -1, leaving an invisible full-screen
    // layer that swallows every tap on the screen behind. Gate it on our own
    // open/closed state instead.
    const isSheetOpen = sheetIndex >= 0;
    // Stacking must live on the outer layer now that it wraps the sheet.
    const containerLayerStyle = useMemo(
      () => ({
        zIndex: isSheetOpen ? 1000 : 0,
        elevation: isSheetOpen ? 1000 : 0,
      }),
      [isSheetOpen],
    );
    const renderBackdrop = useCallback(
      (props: BottomSheetDefaultBackdropProps) => (
        <View
          style={StyleSheet.absoluteFill}
          pointerEvents={isSheetOpen ? "box-none" : "none"}
        >
          <BottomSheetBackdrop
            {...props}
            disappearsOnIndex={-1}
            appearsOnIndex={0}
            pressBehavior="close"
          />
        </View>
      ),
      [isSheetOpen],
    );

    const handleChange = useCallback(
      (index: number) => {
        setSheetIndex(index);
        onChange?.(index);
      },
      [onChange],
    );

    const handleClose = useCallback(() => {
      setSheetIndex(-1);
      onClose?.();
    }, [onClose]);

    return (
      // Plain-View `pointerEvents` prop: Android ignores the style-based one on
      // gorhom's animated container, so a closed sheet peeking above the
      // edge-to-edge nav bar could still steal taps (e.g. focus its search
      // input when pressing a footer button behind it).
      <View
        style={[StyleSheet.absoluteFill, containerLayerStyle]}
        pointerEvents={isSheetOpen ? "box-none" : "none"}
      >
        <BottomSheet
          ref={sheetRef}
          index={-1}
          snapPoints={resolvedSnapPoints}
          enableDynamicSizing={false}
          animateOnMount={false}
          enablePanDownToClose
          onClose={handleClose}
          onChange={handleChange}
          footerComponent={footerComponent}
          backdropComponent={renderBackdrop}
          backgroundStyle={sheetBackgroundStyle}
          handleStyle={handleContainerStyle}
          handleIndicatorStyle={styles.handle}
          containerStyle={containerStyle}
        >
          {scrollable ? (
            <BottomSheetScrollView
              contentContainerStyle={scrollContentStyle}
              showsVerticalScrollIndicator={false}
            >
              <SheetVisibleHeightProvider>
                {children}
              </SheetVisibleHeightProvider>
            </BottomSheetScrollView>
          ) : (
            children
          )}
        </BottomSheet>
      </View>
    );
  },
);

const styles = StyleSheet.create({
  sheetBackground: {
    backgroundColor: Colors.light.greybuttonBackground,
  },
  handleContainer: {
    paddingTop: ms(8),
    paddingBottom: ms(4),
  },
  handle: {
    backgroundColor: Colors.light.grey,
    width: ms(102),
  },
  content: {
    paddingHorizontal: ms(20),
    paddingBottom: BOTTOM_SHEET_CONTENT_PADDING_BOTTOM,
    flexGrow: 1,
  },
});
