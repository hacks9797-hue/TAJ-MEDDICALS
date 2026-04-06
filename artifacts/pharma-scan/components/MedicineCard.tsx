import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { MedicineProfile } from "@/context/DatabaseContext";

interface MedicineCardProps {
  profile: MedicineProfile;
  onPress?: () => void;
  compact?: boolean;
}

export default function MedicineCard({ profile, onPress, compact }: MedicineCardProps) {
  const colors = useColors();
  const changeDir =
    profile.previousRate !== null
      ? profile.latestRate > profile.previousRate
        ? "up"
        : "down"
      : null;

  if (compact) {
    return (
      <TouchableOpacity
        style={[styles.compactCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={onPress}
        activeOpacity={0.75}
      >
        <View style={styles.compactLeft}>
          <Text
            style={[styles.compactName, { color: colors.foreground }]}
            numberOfLines={1}
          >
            {profile.medicineName}
          </Text>
          <Text style={[styles.compactSub, { color: colors.mutedForeground }]}>
            {profile.distributors.slice(0, 2).join(", ")}
            {profile.distributors.length > 2 ? ` +${profile.distributors.length - 2}` : ""}
          </Text>
        </View>
        <View style={styles.compactRight}>
          <Text style={[styles.compactRate, { color: colors.primary }]}>
            Rs.{profile.latestRate.toFixed(2)}
          </Text>
          {changeDir && (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor:
                    changeDir === "up"
                      ? colors.destructive + "18"
                      : colors.success + "18",
                },
              ]}
            >
              <Ionicons
                name={changeDir === "up" ? "trending-up" : "trending-down"}
                size={12}
                color={changeDir === "up" ? colors.destructive : colors.success}
              />
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={styles.topRow}>
        <View style={styles.nameWrap}>
          <Text
            style={[styles.name, { color: colors.foreground }]}
            numberOfLines={2}
          >
            {profile.medicineName}
          </Text>
          <Text style={[styles.records, { color: colors.mutedForeground }]}>
            {profile.records.length} batch{profile.records.length !== 1 ? "es" : ""}
          </Text>
        </View>
        <View style={styles.rateBox}>
          <Text style={[styles.currentRate, { color: colors.primary }]}>
            Rs.{profile.latestRate.toFixed(2)}
          </Text>
          {profile.previousRate !== null && (
            <Text style={[styles.prevRate, { color: colors.mutedForeground }]}>
              was Rs.{profile.previousRate.toFixed(2)}
            </Text>
          )}
          {changeDir && (
            <View
              style={[
                styles.changePill,
                {
                  backgroundColor:
                    changeDir === "up"
                      ? colors.destructive + "18"
                      : colors.success + "18",
                },
              ]}
            >
              <Ionicons
                name={changeDir === "up" ? "trending-up" : "trending-down"}
                size={12}
                color={changeDir === "up" ? colors.destructive : colors.success}
              />
              <Text
                style={[
                  styles.changePillText,
                  {
                    color:
                      changeDir === "up" ? colors.destructive : colors.success,
                  },
                ]}
              >
                {changeDir === "up" ? "Price ↑" : "Price ↓"}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      <View style={styles.bottomRow}>
        <View style={styles.metaItem}>
          <Ionicons name="business-outline" size={13} color={colors.mutedForeground} />
          <Text
            style={[styles.metaText, { color: colors.mutedForeground }]}
            numberOfLines={1}
          >
            {profile.distributors.slice(0, 2).join(", ")}
            {profile.distributors.length > 2 ? ` +${profile.distributors.length - 2}` : ""}
          </Text>
        </View>
        {profile.records[0]?.expiryDate ? (
          <View style={styles.metaItem}>
            <Ionicons name="calendar-outline" size={13} color={colors.mutedForeground} />
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {profile.records[0].expiryDate}
            </Text>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  nameWrap: {
    flex: 1,
    marginRight: 12,
  },
  name: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 2,
  },
  records: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  rateBox: {
    alignItems: "flex-end",
  },
  currentRate: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  prevRate: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textDecorationLine: "line-through",
  },
  changePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
  },
  changePillText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  bottomRow: {
    flexDirection: "row",
    gap: 16,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flex: 1,
  },
  metaText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  compactCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginBottom: 8,
  },
  compactLeft: {
    flex: 1,
    marginRight: 8,
  },
  compactName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 2,
  },
  compactSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  compactRight: {
    alignItems: "flex-end",
    gap: 4,
  },
  compactRate: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  badge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
});
