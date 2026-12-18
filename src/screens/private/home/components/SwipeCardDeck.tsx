import { Colors } from "@/constants/theme";
import { fonts } from "@/assets/fonts";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  type LayoutChangeEvent,
  StyleSheet,
  useWindowDimensions,
  View,
  Text,
  TouchableOpacity,
} from "react-native";
import AntDesign from "@expo/vector-icons/AntDesign";
import { AllDoneCheckIcon } from "@/assets/icons/AllDoneCheckIcon";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolation,
  type SharedValue,
} from "react-native-reanimated";
import {
  CONTAINER_CARD_RADIUS,
  ContainerCard,
  type ContainerCardData,
} from "./ContainerCard";

const SCREEN_H_PADDING = 16;
/** Initial guess until the real card height is measured. */
const CARD_HEIGHT = 160;
const SWIPE_THRESHOLD = 100;
/** How far each under-card's bottom edge peeks below the card above it. */
const STACK_PEEK_Y = 14;
/** Horizontal inset (per side) of each under-card relative to the one above. */
const STACK_INSET_X = 12;
const MAX_ROTATION = 5;
const EMPTY_AUTO_COLLAPSE_MS = 1500;
const COLLAPSE_DURATION_MS = 320;
/**
 * Only one under-card is visible (matches design); deeper cards sit exactly
 * behind it until they move up.
 */
const MAX_STACK_LEVEL = 1;
/**
 * Black overlay opacity per stack level — the strip peeking below the top
 * card reads slightly darker but stays clearly visible against the page.
 */
const STACK_DIM = [0, 0.25];

/** Scale for a stack level so each side is inset by STACK_INSET_X per level. */
const getStackScale = (level: number, cardWidth: number) => {
  "worklet";
  return 1 - (2 * STACK_INSET_X * level) / cardWidth;
};

/**
 * translateY for a stack level: the card is scaled around its center, so
 * shift it down by the shrink amount plus the peek so its bottom edge shows
 * exactly STACK_PEEK_Y * level below the top card.
 */
const getStackOffset = (
  level: number,
  cardWidth: number,
  cardHeight: number,
) => {
  "worklet";
  const scale = getStackScale(level, cardWidth);
  return (cardHeight * (1 - scale)) / 2 + STACK_PEEK_Y * level;
};

/** Height the deck paints, so the gap below it is identical for any count. */
const getStackHeight = (cardHeight: number, cardCount: number) => {
  const levels = Math.min(Math.max(cardCount - 1, 0), MAX_STACK_LEVEL);
  return cardHeight + STACK_PEEK_Y * levels;
};

type SwipeCardDeckProps = {
  data: ContainerCardData[];
  renderTextWithHighlight: (
    text: string,
    highlightedTexts: string[],
  ) => Array<{ text: string; highlighted: boolean }>;
  /** Fires once the top card finishes its dismiss animation. */
  onCardSwiped?: (swipedIndex: number) => void;
  /** Fires when the last card has been fully swiped away. */
  onAllCardsSwiped?: () => void;
  showPagination?: boolean;
  /** False for cards the user can't dismiss (the next-cycle card). */
  swipeEnabled?: boolean;
};

type DeckSwipeCardProps = {
  item: ContainerCardData;
  cardWidth: number;
  /** Shared card height so every layer lines up (tallest measured card). */
  cardHeight: number;
  onMeasure: (height: number) => void;
  stackIndex: number;
  total: number;
  /** True when this is the only remaining content card. */
  isLastCard: boolean;
  dragX: SharedValue<number>;
  renderTextWithHighlight: SwipeCardDeckProps["renderTextWithHighlight"];
  onSwiped: () => void;
  swipeEnabled: boolean;
};

const DeckSwipeCard = ({
  item,
  cardWidth,
  cardHeight,
  onMeasure,
  stackIndex,
  total,
  isLastCard,
  dragX,
  renderTextWithHighlight,
  onSwiped,
  swipeEnabled,
}: DeckSwipeCardProps) => {
  const level = Math.min(stackIndex, MAX_STACK_LEVEL);
  const translateX = useSharedValue(0);

  const panGesture = Gesture.Pan()
    .enabled(stackIndex === 0 && swipeEnabled)
    .activeOffsetX([-12, 12])
    .failOffsetY([-10, 10])
    .onUpdate((e) => {
      translateX.value = e.translationX;
      dragX.value = e.translationX;
    })
    .onEnd((e) => {
      const wentFarEnough =
        Math.abs(e.translationX) > SWIPE_THRESHOLD ||
        Math.abs(e.velocityX) > 800;
      const direction =
        e.translationX !== 0
          ? Math.sign(e.translationX)
          : Math.sign(e.velocityX);
      // Last card: only dismiss left (WHOOP video). Intermediate: either side.
      const shouldDismiss = wentFarEnough && (!isLastCard || direction < 0);

      if (shouldDismiss) {
        translateX.value = withTiming(
          direction * (cardWidth + 150),
          { duration: 280 },
          (finished) => {
            if (finished) {
              dragX.value = 0;
              runOnJS(onSwiped)();
            }
          },
        );
      } else {
        translateX.value = withSpring(0, { damping: 18, stiffness: 200 });
        dragX.value = withSpring(0, { damping: 18, stiffness: 200 });
      }
    });

  const cardAnimatedStyle = useAnimatedStyle(() => {
    if (stackIndex === 0) {
      // Rotate from bottom-center pivot so the top of the card swings away
      // while the bottom stays anchored — matches the Figma peeling motion.
      const rotateDeg = interpolate(
        translateX.value,
        [-cardWidth / 2, 0, cardWidth / 2],
        [-MAX_ROTATION, 0, MAX_ROTATION],
        Extrapolation.CLAMP,
      );
      const rotateRad = (rotateDeg * Math.PI) / 180;
      const pivotY = cardHeight / 2;
      const pivotOffsetX = -pivotY * Math.sin(rotateRad);
      const pivotOffsetY = pivotY - pivotY * Math.cos(rotateRad);

      return {
        transform: [
          { translateX: translateX.value + pivotOffsetX },
          { translateY: -pivotOffsetY },
          { rotate: `${0}deg` },
        ],
        zIndex: total,
      };
    }

    // Under-cards rise toward the front as the top card is dragged.
    const progress = interpolate(
      Math.abs(dragX.value),
      [0, SWIPE_THRESHOLD],
      [0, 1],
      Extrapolation.CLAMP,
    );
    const nextLevel = Math.min(stackIndex - 1, MAX_STACK_LEVEL);
    const baseOffset = getStackOffset(level, cardWidth, cardHeight);
    const baseScale = getStackScale(level, cardWidth);
    const nextOffset = getStackOffset(nextLevel, cardWidth, cardHeight);
    const nextScale = getStackScale(nextLevel, cardWidth);

    return {
      transform: [
        {
          translateY: interpolate(progress, [0, 1], [baseOffset, nextOffset]),
        },
        {
          scale: interpolate(progress, [0, 1], [baseScale, nextScale]),
        },
      ],
      zIndex: total - stackIndex,
    };
  });

  // Darken under-cards; lighten toward the next level as they rise forward.
  const dimAnimatedStyle = useAnimatedStyle(() => {
    if (stackIndex === 0) return { opacity: 0 };
    const progress = interpolate(
      Math.abs(dragX.value),
      [0, SWIPE_THRESHOLD],
      [0, 1],
      Extrapolation.CLAMP,
    );
    const nextLevel = Math.min(stackIndex - 1, MAX_STACK_LEVEL);
    return {
      opacity: interpolate(
        progress,
        [0, 1],
        [STACK_DIM[level], STACK_DIM[nextLevel]],
      ),
    };
  });

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View
        style={[styles.cardWrapper, { width: cardWidth }, cardAnimatedStyle]}
      >
        <View
          onLayout={(e: LayoutChangeEvent) =>
            onMeasure(e.nativeEvent.layout.height)
          }
        >
          <ContainerCard
            item={item}
            cardWidth={cardWidth}
            renderTextWithHighlight={renderTextWithHighlight}
            style={{ minHeight: cardHeight }}
          />
          <Animated.View
            pointerEvents="none"
            style={[styles.dimOverlay, dimAnimatedStyle]}
          />
        </View>
        {stackIndex === 0 && (
          <View style={styles.remainingBadge}>
            <Text style={styles.remainingBadgeTick}>✓</Text>
            <Text style={styles.remainingBadgeText}>{total}</Text>
          </View>
        )}
      </Animated.View>
    </GestureDetector>
  );
};

export const SwipeCardDeck = ({
  data,
  renderTextWithHighlight,
  onCardSwiped,
  onAllCardsSwiped,
  showPagination = true,
  swipeEnabled = true,
}: SwipeCardDeckProps) => {
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = windowWidth - SCREEN_H_PADDING * 2;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDismissed, setIsDismissed] = useState(false);
  const [showEmptyState, setShowEmptyState] = useState(false);
  const collapsingRef = useRef(false);
  const autoCollapseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  // Tallest rendered card; all cards use it as minHeight so layers align.
  const [cardHeight, setCardHeight] = useState(CARD_HEIGHT);
  const handleCardMeasure = useCallback((height: number) => {
    if (height <= 0) return;
    setCardHeight((prev) =>
      Math.abs(height - prev) > 0.5 && height > prev ? height : prev,
    );
  }, []);

  const dragX = useSharedValue(0);
  const deckHeight = useSharedValue(getStackHeight(CARD_HEIGHT, data.length));
  const deckOpacity = useSharedValue(1);

  const remainingCards = data.slice(activeIndex);
  const contentRemaining = remainingCards.length;
  const targetContentHeight = getStackHeight(
    cardHeight,
    Math.max(contentRemaining, 1),
  );

  useEffect(() => {
    if (!showEmptyState && !collapsingRef.current) {
      deckHeight.value = withTiming(targetContentHeight, { duration: 180 });
    }
  }, [targetContentHeight, showEmptyState, deckHeight]);

  const finishUnmount = useCallback(() => {
    setIsDismissed(true);
  }, []);

  const collapseDeck = useCallback(() => {
    if (collapsingRef.current) return;
    collapsingRef.current = true;
    if (autoCollapseTimerRef.current) {
      clearTimeout(autoCollapseTimerRef.current);
      autoCollapseTimerRef.current = null;
    }
    deckOpacity.value = withTiming(0, { duration: COLLAPSE_DURATION_MS });
    deckHeight.value = withTiming(
      0,
      { duration: COLLAPSE_DURATION_MS },
      (finished) => {
        if (finished) runOnJS(finishUnmount)();
      },
    );
  }, [deckHeight, deckOpacity, finishUnmount]);

  // Auto-collapse ~1.5s after "You're all set" (FAB can dismiss early).
  useEffect(() => {
    if (!showEmptyState || collapsingRef.current) return;
    autoCollapseTimerRef.current = setTimeout(() => {
      collapseDeck();
    }, EMPTY_AUTO_COLLAPSE_MS);
    return () => {
      if (autoCollapseTimerRef.current) {
        clearTimeout(autoCollapseTimerRef.current);
        autoCollapseTimerRef.current = null;
      }
    };
  }, [showEmptyState, collapseDeck]);

  const handleCardSwiped = useCallback(() => {
    const swipedIndex = activeIndex;
    const next = Math.min(activeIndex + 1, data.length);
    setActiveIndex(next);
    onCardSwiped?.(swipedIndex);
    if (next >= data.length) {
      setShowEmptyState(true);
      onAllCardsSwiped?.();
    }
  }, [activeIndex, data.length, onAllCardsSwiped, onCardSwiped]);

  const deckAnimatedStyle = useAnimatedStyle(() => ({
    height: deckHeight.value,
    opacity: deckOpacity.value,
    overflow: "hidden" as const,
  }));

  if (isDismissed) {
    return null;
  }

  return (
    <Animated.View style={deckAnimatedStyle}>
      <View
        style={[styles.deckContainer, { width: cardWidth, height: "100%" }]}
      >
        {showEmptyState || contentRemaining === 0 ? (
          <View style={[styles.emptyStateContainer, { minHeight: cardHeight }]}>
            <View style={styles.emptyStateCenter}>
              <AllDoneCheckIcon size={48} color={Colors.light.white} />
              <Text style={styles.emptyStateText}>You're all set!</Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.emptyStateDoneBtn}
              onPress={collapseDeck}
            >
              <AntDesign name="check" size={18} color={Colors.light.white} />
            </TouchableOpacity>
          </View>
        ) : (
          remainingCards
            .slice()
            .reverse()
            .map((item, reversedIndex) => {
              const stackIndex = remainingCards.length - 1 - reversedIndex;
              return (
                <DeckSwipeCard
                  key={`${activeIndex}-${item.id}`}
                  item={item}
                  cardWidth={cardWidth}
                  cardHeight={cardHeight}
                  onMeasure={handleCardMeasure}
                  stackIndex={stackIndex}
                  total={remainingCards.length - stackIndex}
                  isLastCard={remainingCards.length === 1}
                  dragX={dragX}
                  renderTextWithHighlight={renderTextWithHighlight}
                  onSwiped={stackIndex === 0 ? handleCardSwiped : () => {}}
                  swipeEnabled={swipeEnabled}
                />
              );
            })
        )}
      </View>

      {showPagination && contentRemaining > 0 && !showEmptyState && (
        <View style={styles.dotRow}>
          {data.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                index === activeIndex ? styles.dotActive : styles.dotInactive,
              ]}
            />
          ))}
        </View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  deckContainer: {
    position: "relative",
  },
  cardWrapper: {
    position: "absolute",
    top: 0,
    left: 0,
  },
  dimOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#000",
    borderRadius: CONTAINER_CARD_RADIUS,
  },
  remainingBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 24,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: Colors.light.calendarBg,
    justifyContent: "center",
    alignItems: "center",
    gap: 1,
  },
  remainingBadgeTick: {
    color: Colors.light.white,
    fontSize: 12,
    fontFamily: fonts.primary.semiBold,
    lineHeight: 14,
  },
  remainingBadgeText: {
    color: Colors.light.white,
    fontSize: 13,
    fontFamily: fonts.primary.semiBold,
    lineHeight: 16,
  },
  dotRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 14,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  dotActive: {
    backgroundColor: Colors.light.green,
  },
  dotInactive: {
    backgroundColor: Colors.light.calendarBg,
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.light.blackBackground,
    borderRadius: 12,
    padding: 16,
    position: "relative",
  },
  emptyStateCenter: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 46,
  },
  emptyStateText: {
    color: Colors.light.white,
    fontSize: 14,
    fontFamily: fonts.primary.semiBold,
    marginTop: 6,
  },
  emptyStateDoneBtn: {
    position: "absolute",
    top: 10,
    right: 6,
    width: 32,
    height: 32,
    borderRadius: 7,
    backgroundColor: Colors.light.green,
    justifyContent: "center",
    alignItems: "center",
  },
});
