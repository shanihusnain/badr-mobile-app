import type { ImageSourcePropType, ImageStyle } from "react-native";
import {
  tutorialIntroVideo,
  tutorialNextCycleCard,
  tutorialNotificationsCard,
  tutorialSetupJournalCard,
  tutorialSupportTeamCard,
} from "@/assets/images";

/** A card photo and how Figma crops it inside the 343×190 frame. */
export type TutorialCardArt = {
  source: ImageSourcePropType;
  /** Figma crop (percent of the card); omitted = cover. */
  crop?: Pick<ImageStyle, "left" | "top" | "width" | "height">;
  opacity?: number;
};

/** Figma "Frame 1000002307" — the intro video card. */
export const TUTORIAL_VIDEO_ART: TutorialCardArt = {
  source: tutorialIntroVideo,
  crop: { left: "-1.17%", top: "-5.88%", width: "102.33%", height: "119.57%" },
};

/** Task card art by backend task key, from the Figma Getting Started frames. */
export const TUTORIAL_TASK_ART: Readonly<Record<string, TutorialCardArt>> = {
  SET_UP_JOURNAL: { source: tutorialSetupJournalCard },
  FORGE_SUPPORT_TEAM: {
    source: tutorialSupportTeamCard,
    crop: { left: 0, top: "-4.79%", width: "100%", height: "276.66%" },
    opacity: 0.5,
  },
  PREPARE_NEXT_CYCLE: {
    source: tutorialNextCycleCard,
    crop: { left: 0, top: "-18.07%", width: "100%", height: "118.41%" },
  },
  PERSONALIZE_NOTIFICATIONS: { source: tutorialNotificationsCard },
};
