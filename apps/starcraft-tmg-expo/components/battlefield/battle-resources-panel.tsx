import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

export type BattleResourceCard = {
  cardInstanceId: string; cardName: string; resource: number; resourceType: string; readiness: string;
};

const resourceLabels: Record<string, string> = { CP: "CP", BM: "BM", Biomass: "BM", PE: "PE", Energy: "PE" };

export function BattleResourcesPanel({ zh, cards, selected, onSelect }: {
  zh: boolean; cards: BattleResourceCard[]; selected: string | null; onSelect: (id: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  if (!cards.length) return null;
  const types = [...new Set(cards.map(card => resourceLabels[card.resourceType]).filter(Boolean))];
  const totals = types.map(type => [type, cards.reduce((sum, card) =>
    card.readiness === "ready" && resourceLabels[card.resourceType] === type
      ? sum + (Number.isFinite(card.resource) ? card.resource : 0) : sum, 0)].join(" ")).join(" · ");
  const exhausted = cards.filter(card => card.readiness === "exhausted").length;
  return <View style={styles.panel} testID="battle-resource-tray">
    <Pressable accessibilityRole="button" accessibilityState={{expanded: open}}
      onPress={() => setOpen(value => !value)} style={styles.row}>
      <Text style={styles.title}>{zh ? "战术牌与资源" : "Tactical cards & resources"}</Text>
      <Text style={styles.summary}>{totals} · {zh ? `横置 ${exhausted}/${cards.length}` : `Exhausted ${exhausted}/${cards.length}`} {open ? "▴" : "▾"}</Text>
    </Pressable>
    {open && <ScrollView nestedScrollEnabled style={styles.list} contentContainerStyle={styles.content}>
      <Text style={styles.hint}>{zh ? "点卡片筛选相关行动。余额为就绪卡上的资源总值。" : "Select a card to filter actions. Totals count resources on ready cards."}</Text>
      {cards.map(card => <Pressable key={card.cardInstanceId} accessibilityRole="button"
        accessibilityState={{selected: card.cardInstanceId === selected}}
        testID={`battle-resource-card-${card.cardInstanceId}`}
        style={[styles.card, selected === card.cardInstanceId && styles.selected]}
        onPress={() => onSelect(card.cardInstanceId === selected ? null : card.cardInstanceId)}>
        <Text style={styles.title}>{card.cardName}</Text>
        <Text style={card.readiness === "exhausted" ? styles.exhausted : styles.summary}>
          {card.resource} {resourceLabels[card.resourceType] || card.resourceType} · {card.readiness === "exhausted"
            ? (zh ? "已横置" : "Exhausted") : card.readiness === "ready" ? (zh ? "就绪" : "Ready") : (zh ? "不可用" : "Unavailable")}
        </Text>
      </Pressable>)}
    </ScrollView>}
  </View>;
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderColor: "#245268", backgroundColor: "#0b1d2b", borderRadius: 10, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, padding: 11, justifyContent: "space-between" },
  list: { maxHeight: 240 },
  content: { paddingHorizontal: 11, paddingBottom: 11, gap: 6 },
  card: { padding: 8, borderWidth: 1, borderColor: "#244359", borderRadius: 7, gap: 3 },
  selected: { borderColor: "#74d9f3", backgroundColor: "#143548" },
  title: { color: "#e1f3fa", fontWeight: "600", fontSize: 13 },
  summary: { color: "#99dfec", fontSize: 12 },
  exhausted: { color: "#ffd391", fontSize: 12 },
  hint: { color: "#a2becb", fontSize: 11, marginBottom: 2 },
});
