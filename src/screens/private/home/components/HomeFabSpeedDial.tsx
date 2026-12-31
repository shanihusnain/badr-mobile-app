import React, { memo, useCallback, useMemo, useRef, useState } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useTypedTranslation } from "@/i18next/useTypedTranslation";
import { styles } from "../styles";
import { FabButtonShootIcon } from "@/assets/icons/FabButtonShootIcon";
import { JournalBookIconGoldenFabButtonIcon } from "@/assets/icons/JournalBookIconGoldenFabButtonIcon";
import { HomeScreenGlowyMinusIcon, PlusGlowyIcon } from "@/assets/icons";
import { ms, s } from "@/src/utils/responsive";

const FAB_CLOSE_DURATION_MS = 180;

const FAB_SPRING_CONFIG = {
  friction: 6,
  tension: 40,
  useNativeDriver: true as const,
};

/** Must match `goldenFab` / `fabOptionIconContainer` sizes in home styles. */
const FAB_SIZE = s(95);
/** BlackScreenWrapper horizontal padding (FAB is positioned inside it). */
const SCREEN_PAD_H = 16;
/** Bottom tabs split the width equally; the last (More) tab is centred at 7/8. */
const TAB_COUNT = 4;
const FAB_BOTTOM_OFFSET = ms(9);
const OPTION_SIZE = s(44);
const MENU_GAP_ABOVE_FAB = ms(-3);
const MENU_ROW_GAP = ms(17);
/** Left edge of the menu in window coords (screen padding 16 + original menu inset). */
const MENU_LEFT = 16 + ms(16);

type FabFrame = { x: number; y: number };

type Props = {
  bottomInset: number;
  onAddDailyProgress: () => void;
  onSetNextMonthsGoals?: () => void;
  onCompleteJournal?: () => void;
  /** Backend `journal/prompt/button.enabled`; false → dimmed and not tappable. */
  completeJournalEnabled?: boolean;
};

function HomeFabSpeedDialComponent({
  bottomInset,
  onAddDailyProgress,
  onSetNextMonthsGoals,
  onCompleteJournal,
  completeJournalEnabled = false,
}: Props) {
  const { t } = useTypedTranslation();
  const fabAnimation = useRef(new Animated.Value(0)).current;
  const [isMenuMounted, setIsMenuMounted] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [fabWindowFrame, setFabWindowFrame] = useState<FabFrame | null>(null);
  /** Window position of the Modal's root, measured with the same API as the FAB. */
  const [modalOrigin, setModalOrigin] = useState<FabFrame | null>(null);
  const fabRef = useRef<View>(null);
  const overlayRootRef = useRef<View>(null);
  const { width: windowWidth } = useWindowDimensions();

  /**
   * FAB position in the Modal's own coordinates. Android's measureInWindow can
   * exclude the status bar while a translucent Modal starts at the very top, so
   * subtract the Modal root's measured origin to cancel any platform offset.
   */
  const fabFrame = useMemo<FabFrame | null>(
    () =>
      fabWindowFrame && modalOrigin
        ? {
            x: fabWindowFrame.x - modalOrigin.x,
            y: fabWindowFrame.y - modalOrigin.y,
          }
        : null,
    [fabWindowFrame, modalOrigin],
  );

  /**
   * Measure the Modal root and the FAB together, once the Modal window is
   * actually shown. On Android the Modal is a separate window: measuring on its
   * first layout can run before that window is attached/positioned, giving a
   * stale origin (and the overlay FAB visibly jumps off the real one).
   */
  const measureOverlayAnchors = useCallback(() => {
    // Start the open animation only after the measured positions have been
    // rendered. A re-render while a native-driver animation is mid-flight can
    // leave it stuck part-way on Android (menu rendered dim).
    const startOpenAnimation = () =>
      requestAnimationFrame(() => {
        Animated.spring(fabAnimation, {
          ...FAB_SPRING_CONFIG,
          toValue: 1,
        }).start();
      });

    requestAnimationFrame(() => {
      const overlayRoot = overlayRootRef.current;
      const fab = fabRef.current;
      if (!overlayRoot || !fab) {
        startOpenAnimation();
        return;
      }
      overlayRoot.measureInWindow((ox, oy) => {
        fab.measureInWindow((fx, fy) => {
          setFabWindowFrame({ x: fx, y: fy });
          setModalOrigin({ x: ox, y: oy });
          startOpenAnimation();
        });
      });
    });
  }, [fabAnimation]);

  const fabTranslateY = useMemo(
    () =>
      fabAnimation.interpolate({
        inputRange: [0, 1],
        outputRange: [ms(30), 0],
      }),
    [fabAnimation],
  );

  /** Area above the FAB (window coords); the menu is pinned to its bottom edge. */
  const menuAreaStyle = useMemo(
    () =>
      fabFrame
        ? {
            position: "absolute" as const,
            top: 0,
            left: 0,
            right: 0,
            height: fabFrame.y - MENU_GAP_ABOVE_FAB,
          }
        : null,
    [fabFrame],
  );

  const menuPositionStyle = useMemo(
    () =>
      fabFrame
        ? {
            bottom: 0,
            left: MENU_LEFT,
            right:
              windowWidth -
              (fabFrame.x + FAB_SIZE) +
              (FAB_SIZE - OPTION_SIZE) / 2,
          }
        : null,
    [fabFrame, windowWidth],
  );

  const overlayFabStyle = useMemo(
    () => (fabFrame ? { left: fabFrame.x, top: fabFrame.y } : null),
    [fabFrame],
  );

  const fabBottomStyle = useMemo(
    () => ({
      bottom: bottomInset + FAB_BOTTOM_OFFSET,
      // Centre the FAB on the More tab icon: centreX = width * (2n-1)/2n.
      right: windowWidth / (2 * TAB_COUNT) - FAB_SIZE / 2 - SCREEN_PAD_H,
    }),
    [bottomInset, windowWidth],
  );

  const closeMenu = useCallback(() => {
    setIsExpanded(false);
    // Start after the minus→plus re-render has committed (no re-render while the
    // native animation runs). Short timing, not the bouncy spring: the Modal
    // swallows every touch until it unmounts.
    requestAnimationFrame(() => {
      Animated.timing(fabAnimation, {
        toValue: 0,
        duration: FAB_CLOSE_DURATION_MS,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          // Keep the overlay FAB positioned until the Modal is gone; the real
          // FAB is already visible underneath it, so unmounting causes no flicker.
          setIsMenuMounted(false);
        }
      });
    });
  }, [fabAnimation]);

  const openMenu = useCallback(() => {
    fabAnimation.stopAnimation();
    fabAnimation.setValue(0);
    // Re-measured in the Modal's onShow (window insets can change between opens);
    // the overlay stays hidden until then.
    setModalOrigin(null);
    setIsMenuMounted(true);
    setIsExpanded(true);
  }, [fabAnimation]);

  const toggleFabMenu = useCallback(() => {
    if (isExpanded) {
      closeMenu();
      return;
    }
    openMenu();
  }, [closeMenu, isExpanded, openMenu]);

  const handleSetNextMonthsGoals = useCallback(() => {
    closeMenu();
    onSetNextMonthsGoals?.();
  }, [closeMenu, onSetNextMonthsGoals]);

  const handleCompleteJournal = useCallback(() => {
    closeMenu();
    onCompleteJournal?.();
  }, [closeMenu, onCompleteJournal]);

  const handleAddDailyProgress = useCallback(() => {
    closeMenu();
    onAddDailyProgress();
  }, [closeMenu, onAddDailyProgress]);

  return (
    <>
      <Modal
        visible={isMenuMounted}
        transparent
        animationType="none"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={closeMenu}
        onShow={measureOverlayAnchors}
      >
        <Animated.View style={[styles.backdrop, { opacity: fabAnimation }]}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={closeMenu}
          />
        </Animated.View>

        <View
          ref={overlayRootRef}
          collapsable={false}
          pointerEvents="box-none"
          // Hidden until both positions are known so nothing flashes at (0, 0).
          // zIndex above `styles.backdrop` (998): siblings stack by zIndex, so
          // without it the backdrop draws over the menu and the FAB copy.
          style={[
            StyleSheet.absoluteFill,
            { zIndex: 999, opacity: fabFrame ? 1 : 0 },
          ]}
        >
          <View pointerEvents="box-none" style={menuAreaStyle}>
            <Animated.View
              pointerEvents="box-none"
              style={[
                styles.fabMenuContainer,
                menuPositionStyle,
                {
                  opacity: fabAnimation,
                  transform: [{ translateY: fabTranslateY }],
                  gap: MENU_ROW_GAP,
                },
              ]}
            >
              <TouchableOpacity
                style={styles.fabOptionRow}
                activeOpacity={0.8}
                onPress={handleSetNextMonthsGoals}
              >
                <Text style={styles.fabOptionLabel}>
                  {t("homeScreen.setNextMonthsGoals")}
                </Text>
                <View style={styles.fabOptionIconContainer}>
                  <FabButtonShootIcon size={ms(25)} color="white" />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.fabOptionRow,
                  !completeJournalEnabled && styles.fabOptionRowDisabled,
                ]}
                activeOpacity={0.8}
                onPress={handleCompleteJournal}
                disabled={!completeJournalEnabled}
                accessibilityState={{ disabled: !completeJournalEnabled }}
              >
                <Text style={styles.fabOptionLabel}>
                  {t("homeScreen.completeYourJournal")}
                </Text>
                <View style={styles.fabOptionIconContainer}>
                  <View
                    style={{
                      width: "100%",
                      height: "100%",
                      alignItems: "center",
                      justifyContent: "center",
                      transform: [{ translateX: ms(3) }],
                    }}
                  >
                    <JournalBookIconGoldenFabButtonIcon
                      size={ms(23)}
                      color="white"
                    />
                  </View>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.fabOptionRow}
                activeOpacity={0.8}
                onPress={handleAddDailyProgress}
              >
                <Text style={styles.fabOptionLabel}>
                  {t("homeScreen.addDailyProgress")}
                </Text>
                <View style={styles.fabOptionIconContainer}>
                  <MaterialCommunityIcons
                    name="plus"
                    size={ms(26)}
                    color="white"
                  />
                </View>
              </TouchableOpacity>
            </Animated.View>
          </View>

          {/* Overlay copy of the FAB so it stays above the backdrop. */}
          <TouchableOpacity
            activeOpacity={0.8}
            // Toggle (not just close) so a tap during the close fade reopens the menu.
            onPress={toggleFabMenu}
            style={[styles.goldenFab, overlayFabStyle]}
            accessibilityRole="button"
            accessibilityState={{ expanded: isExpanded }}
          >
            {isExpanded ? (
              <HomeScreenGlowyMinusIcon size={FAB_SIZE} />
            ) : (
              <PlusGlowyIcon size={FAB_SIZE} />
            )}
          </TouchableOpacity>
        </View>
      </Modal>

      <TouchableOpacity
        ref={fabRef}
        activeOpacity={0.8}
        onPress={toggleFabMenu}
        // Hidden while the overlay is up: the Modal draws its own FAB copy, and on
        // some Android devices the two windows' coordinates don't line up exactly,
        // so this one would peek through the backdrop as a second button.
        style={[
          styles.goldenFab,
          fabBottomStyle,
          // Only once the overlay copy is positioned, so the FAB never blinks out.
          // Visible again as soon as closing starts, so it is already in place
          // under the overlay copy when the Modal unmounts.
          isExpanded && fabFrame && styles.fabHiddenWhileOverlay,
        ]}
        accessibilityRole="button"
        accessibilityState={{ expanded: isExpanded }}
      >
        <PlusGlowyIcon size={FAB_SIZE} />
      </TouchableOpacity>
    </>
  );
}

export const HomeFabSpeedDial = memo(HomeFabSpeedDialComponent);
