import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Modal,
  StatusBar,
} from "react-native";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import { BlackScreenWrapper } from "@/components/atoms/BlackScreenWrapper";
import { LoadingComponent } from "@/components/atoms/LoadingComponent";
import { TutorialPlayButtonIcon } from "@/assets/icons/TutorialPlayButtonIcon";
import { TutorialVideoPlayer } from "@/src/screens/private/setpersonalizedgoals/components/TutorialVideoPlayer";
import { useMarkTutorialViewed } from "@/src/api/mutations/useMarkTutorialViewed";
import {
  isTutorialViewKey,
  useGetTutorials,
  type TutorialTask,
} from "@/src/api/queries/useGetTutorials";
import {
  TUTORIAL_TASK_ART,
  TUTORIAL_VIDEO_ART,
  type TutorialCardArt,
} from "./taskAssets";
import { tutorialsStyles as styles } from "./style";

/** A card's photo, cropped as in Figma, under the shared dim layer. */
function CardBackground({ art }: { art: TutorialCardArt | undefined }) {
  return (
    <>
      {art ? (
        <Image
          source={art.source}
          style={[
            art.crop ? [styles.cardImage, art.crop] : styles.cardImageCover,
            art.opacity != null && { opacity: art.opacity },
          ]}
          contentFit={art.crop ? "fill" : "cover"}
        />
      ) : null}
      <View style={styles.cardDim} pointerEvents="none" />
    </>
  );
}

export default function TutorialsScreen() {
  const router = useRouter();
  const { data, isLoading } = useGetTutorials();
  const markViewed = useMarkTutorialViewed();
  const [videoVisible, setVideoVisible] = useState(false);

  const markIfViewKey = useCallback(
    (key: string) => {
      if (!isTutorialViewKey(key)) return;
      markViewed.mutate(key);
    },
    [markViewed],
  );

  const handleOpenVideo = useCallback(() => {
    setVideoVisible(true);
    markIfViewKey(data?.video?.key ?? "INTRO_VIDEO");
  }, [data?.video?.key, markIfViewKey]);

  const handleCloseVideo = useCallback(() => {
    setVideoVisible(false);
  }, []);

  const handleTaskPress = useCallback(
    (task: TutorialTask) => {
      switch (task.key) {
        case "PERSONALIZE_NOTIFICATIONS":
          router.push("/(private)/notifications");
          return;
        case "SET_UP_JOURNAL":
          router.push("/(private)/journalappsetting");
          return;
        case "FORGE_SUPPORT_TEAM":
          router.push("/(private)/createteam");
          return;
        case "PREPARE_NEXT_CYCLE":
          router.push("/(private)/monthlygoalplanner");
          return;
        default:
          if (isTutorialViewKey(task.key)) {
            markIfViewKey(task.key);
          }
      }
    },
    [markIfViewKey, router],
  );

  if (isLoading && !data) {
    return (
      <BlackScreenWrapper>
        <View style={styles.loadingWrap}>
          <LoadingComponent size="large" />
        </View>
      </BlackScreenWrapper>
    );
  }

  if (!data) {
    return (
      <BlackScreenWrapper>
        <Text style={styles.emptyText}>Tutorials not available.</Text>
      </BlackScreenWrapper>
    );
  }

  const progress = data.progress;
  const progressRatio = progress
    ? Math.min(progress.completed, progress.total) / Math.max(progress.total, 1)
    : 0;

  return (
    <BlackScreenWrapper>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.welcome}>
          <Text style={styles.welcomeTitle}>{data.welcome?.title}</Text>
          {data.welcome?.message ? (
            <Text style={styles.welcomeMessage}>{data.welcome.message}</Text>
          ) : null}
        </View>

        <Pressable style={styles.card} onPress={handleOpenVideo}>
          <CardBackground art={TUTORIAL_VIDEO_ART} />
          <View style={styles.videoInfo} pointerEvents="none">
            <TutorialPlayButtonIcon />
            <Text style={styles.videoTitle}>{data.video?.title}</Text>
            <Text style={styles.videoDuration}>
              {data.video?.durationLabel}
            </Text>
          </View>
        </Pressable>

        {/* New users (no goal achieved yet) get no progress bar. */}
        {progress ? (
          <View style={styles.progress}>
            <Text style={styles.progressLabel}>{progress.label}</Text>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${progressRatio * 100}%` },
                ]}
              />
            </View>
          </View>
        ) : null}

        {(data.tasks ?? []).map((task) => (
          <Pressable
            key={task.key}
            style={styles.card}
            onPress={() => handleTaskPress(task)}
          >
            <CardBackground art={TUTORIAL_TASK_ART[task.key]} />
            <Text style={styles.cardTitle} numberOfLines={2}>
              {task.title}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <Modal
        visible={videoVisible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={handleCloseVideo}
      >
        <StatusBar barStyle="light-content" />
        <View style={styles.videoModal}>
          <TutorialVideoPlayer
            videoUrl={data.video?.url ?? undefined}
            onSkip={handleCloseVideo}
          />
        </View>
      </Modal>
    </BlackScreenWrapper>
  );
}
