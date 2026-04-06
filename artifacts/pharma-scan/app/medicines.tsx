import { router } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useDatabase } from "@/context/DatabaseContext";
import MedicineCard from "@/components/MedicineCard";

export default function MedicinesScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { getAllMedicineNames, getMedicineProfile } = useDatabase();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const [sortBy, setSortBy] = useState<"name" | "rate" | "recent">("name");

  const names = getAllMedicineNames();
  let profiles = names
    .map((n) => getMedicineProfile(n))
    .filter(Boolean) as ReturnType<typeof getMedicineProfile>[];

  if (sortBy === "rate") {
    profiles = profiles.sort((a, b) => (b?.latestRate ?? 0) - (a?.latestRate ?? 0));
  } else if (sortBy === "recent") {
    profiles = profiles.sort(
      (a, b) =>
        new Date(b?.records[0]?.createdAt ?? 0).getTime() -
        new Date(a?.records[0]?.createdAt ?? 0).getTime()
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: topPad + 8, borderBottomColor: colors.border },
        ]}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          All Medicines ({profiles.length})
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Sort Bar */}
      <View style={[styles.sortBar, { borderBottomColor: colors.border }]}>
        {(["name", "rate", "recent"] as const).map((s) => (
          <TouchableOpacity
            key={s}
            style={[
              styles.sortBtn,
              sortBy === s && { backgroundColor: colors.primary },
            ]}
            onPress={() => setSortBy(s)}
          >
            <Text
              style={[
                styles.sortBtnText,
                { color: sortBy === s ? "#fff" : colors.mutedForeground },
              ]}
            >
              {s === "name" ? "A-Z" : s === "rate" ? "By Rate" : "Recent"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={profiles}
        keyExtractor={(p) => p!.medicineName}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: bottomPad + 24 },
        ]}
        renderItem={({ item }) =>
          item ? (
            <MedicineCard
              profile={item}
              onPress={() =>
                router.push({
                  pathname: "/medicine/[name]",
                  params: { name: item.medicineName },
                })
              }
            />
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="medkit-outline" size={48} color={colors.mutedForeground} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No medicines yet
            </Text>
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
  sortBar: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  sortBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  sortBtnText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  list: { paddingHorizontal: 16, paddingTop: 12 },
  empty: {
    alignItems: "center",
    paddingTop: 60,
    gap: 12,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
});
