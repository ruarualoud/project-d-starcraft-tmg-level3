import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import type { starcraftTmgBattlefieldUnitMediaAssetsV1 } from "@/lib/level3/battlefield-media-assets-v1";

type UnitMedia = NonNullable<ReturnType<typeof starcraftTmgBattlefieldUnitMediaAssetsV1>>;

const subjectLabels = {
  unit: ["作战单位", "Combat unit"],
  hero: ["英雄", "Hero"],
  structure: ["建筑", "Structure"],
  summon: ["召唤物", "Summon"],
  variant: ["兵种变体", "Unit variant"],
  assault: ["突击模式", "Assault mode"],
  stealth: ["潜行模式", "Stealth mode"],
} as const;

export function UnitCommunicationPortrait({
  label, media, visible, zh,
}: {
  label: string;
  media: UnitMedia;
  visible: boolean;
  zh: boolean;
}) {
  const [reduceMotion, setReduceMotion] = useState(true);
  const [artUnavailable, setArtUnavailable] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const subject = media.portraitPresentation;
  const animateArtwork = Boolean(subject && !media.portraitAnimated);
  const tracksMotion = animateArtwork || media.portraitAnimated;
  const staticPortrait = artUnavailable || (media.portraitAnimated && (!visible || reduceMotion));

  useEffect(() => {
    if (!tracksMotion) return;
    if (Platform.OS === "web") {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      const update = () => setReduceMotion(query.matches);
      update();
      query.addEventListener("change", update);
      return () => query.removeEventListener("change", update);
    }
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReduceMotion(value);
    }, () => {});
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => {
      active = false;
      subscription.remove();
    };
  }, [tracksMotion]);

  useEffect(() => {
    if (!animateArtwork || !visible || reduceMotion) return;
    const timing = (toValue: number) => Animated.timing(progress, {
      toValue,
      duration: 1450,
      easing: Easing.inOut(Easing.sin),
      isInteraction: false,
      useNativeDriver: Platform.OS !== "web",
    });
    const loop = Animated.loop(Animated.sequence([timing(1), timing(0)]));
    loop.start();
    return () => {
      loop.stop();
      progress.setValue(0);
    };
  }, [animateArtwork, progress, reduceMotion, visible]);

  return (
    <View style={[styles.frame, subject && { borderColor: subject.accent }]}>
      <Animated.View
        testID="unit-communication-picture"
        style={[styles.image, animateArtwork && {
          transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.075] }) }],
        }]}
      >
        <Image
          source={staticPortrait ? media.neutralPortrait : media.activePortrait}
          contentFit="cover"
          contentPosition={staticPortrait ? "center" : subject?.position ?? "center"}
          style={[styles.image, !staticPortrait && subject?.position === "right" && styles.rightCrop]}
          accessibilityLabel={label + " communication portrait"}
          autoplay={visible && !reduceMotion}
          onError={!staticPortrait ? () => setArtUnavailable(true) : undefined}
        />
      </Animated.View>
      {subject && (
        <Text style={[styles.badge, { color: subject.accent }]} testID="unit-communication-subject">
          {subjectLabels[subject.kind][zh ? 0 : 1]}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: 106,
    height: 90,
    borderRadius: 8,
    backgroundColor: "#020617",
    borderWidth: 1,
    borderColor: "#67e8f9",
    overflow: "hidden",
  },
  image: { flex: 1 },
  // The official Zagara render is the rightmost portion of a wide press image.
  rightCrop: { position: "absolute", top: 0, right: 0, width: "100%", height: "122%" },
  badge: {
    position: "absolute",
    right: 3,
    bottom: 3,
    backgroundColor: "#0b1523",
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
    fontWeight: "700",
    fontSize: 10,
  },
});
