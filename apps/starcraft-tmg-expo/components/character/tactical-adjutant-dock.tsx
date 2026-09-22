import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useState } from "react";

import { TacticalAdjutantPanel } from "./tactical-adjutant-panel";

export function TacticalAdjutantDock() {
  const { height, width } = useWindowDimensions();
  const [panelExpanded, setPanelExpanded] = useState(false);
  // Narrow/touch layouts: a collapsed companion dock must never obstruct or
  // intercept battle panels — it shrinks to a small corner chip; the full
  // panel mounts only while the operator explicitly expands it.
  const narrow = width < 560;
  const dockWidth = Math.min(440, Math.max(300, width - 24));
  const bottom = Platform.OS === "web" ? 18 : 82;
  const maxHeight = Math.max(220, height - bottom - 86);

  return (
    <View pointerEvents="box-none" style={styles.layer}>
      <View
        pointerEvents="auto"
        style={[styles.dock, { bottom }, narrow && !panelExpanded
          ? styles.dockChip
          : { maxHeight, width: dockWidth }]}
        testID="tactical-adjutant-floating-dock"
      >
        {narrow && !panelExpanded ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="TACTICAL COMMS — open tactical adjutant"
            onPress={() => setPanelExpanded(true)}
            style={styles.chipButton}
          >
            <Text style={styles.chipText}>✦ TACTICAL COMMS</Text>
          </Pressable>
        ) : (
          <ScrollView
            bounces={false}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
            style={[styles.scroll, { maxHeight }]}
          >
            <TacticalAdjutantPanel
              variant="floating"
              defaultExpanded={narrow ? true : undefined}
              onExpandedChange={setPanelExpanded}
            />
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    elevation: 30,
  },
  dock: {
    position: "absolute",
    right: 16,
    borderRadius: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
  },
  dockChip: {
    borderRadius: 22,
  },
  chipButton: {
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: "#07111f",
    borderWidth: 1,
    borderColor: "#164e63",
  },
  chipText: { color: "#67e8f9", fontSize: 12, fontWeight: "900" },
  scroll: {
    flexGrow: 0,
    borderRadius: 14,
  },
  scrollContent: {
    flexGrow: 0,
  },
});
