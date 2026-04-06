import { router } from "expo-router";
import React from "react";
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

export default function AlertsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { priceAlerts, markAlertSeen } = useDatabase();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const sorted = [...priceAlerts].sort(
    (a, b) =>
      new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime()
  );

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
          Price Alerts
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={sorted}
        keyExtractor={(a) => a.id}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: bottomPad + 24 },
        ]}
        renderItem={({ item }) => {
          const dir = item.newRate > item.oldRate ? "up" : "down";
          const diff = Math.abs(item.newRate - item.oldRate).toFixed(2);
          const pct = item.oldRate
            ? (((item.newRate - item.oldRate) / item.oldRate) * 100).toFixed(1)
            : "0";
          const date = new Date(item.detectedAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          });
          // locale intentionally set to en-US for consistent formatting

          return (
            <TouchableOpacity
              style={[
                styles.alertCard,
                {
                  backgroundColor: item.seen ? colors.card : colors.card,
                  borderColor: item.seen ? colors.border : colors.primary + "40",
                  borderLeftWidth: item.seen ? 1 : 3,
                  borderLeftColor: item.seen
                    ? colors.border
                    : dir === "up"
                    ? colors.destructive
                    : colors.success,
                },
              ]}
              onPress={() => {
                markAlertSeen(item.id);
                router.push({
                  pathname: "/medicine/[name]",
                  params: { name: item.medicineName },
                });
              }}
              activeOpacity={0.75}
            >
              {!item.seen && (
                <View
                  style={[
                    styles.unreadDot,
                    {
                      backgroundColor:
                        dir === "up" ? colors.destructive : colors.success,
                    },
                  ]}
                />
              )}
              <View style={styles.alertTop}>
                <View
                  style={[
                    styles.alertIcon,
                    {
                      backgroundColor:
                        dir === "up"
                          ? colors.destructive + "18"
                          : colors.success + "18",
                    },
                  ]}
                >
                  <Ionicons
                    name={dir === "up" ? "trending-up" : "trending-down"}
                    size={22}
                    color={dir === "up" ? colors.destructive : colors.success}
                  />
                </View>
                <View style={styles.alertInfo}>
                  <Text
                    style={[styles.alertName, { color: colors.foreground }]}
                    numberOfLines={1}
                  >
                    {item.medicineName}
                  </Text>
                  <Text
                    style={[styles.alertDist, { color: colors.mutedForeground }]}
                    numberOfLines={1}
                  >
                    {item.distributor}
                  </Text>
                </View>
                <View style={styles.alertRight}>
                  <Text
                    style={[
                      styles.alertDiff,
                      {
                        color:
                          dir === "up" ? colors.destructive : colors.success,
                      },
                    ]}
                  >
                    {dir === "up" ? "+" : "-"}Rs.{diff}
                  </Text>
                  <Text
                    style={[
                      styles.alertPct,
                      {
                        color:
                          dir === "up" ? colors.destructive : colors.success,
                      },
                    ]}
                  >
                    {dir === "up" ? "+" : "-"}{pct}%
                  </Text>
                </View>
              </View>

              <View style={styles.alertRateRow}>
                <View style={[styles.ratePill, { backgroundColor: colors.muted }]}>
                  <Text style={[styles.ratePillLabel, { color: colors.mutedForeground }]}>
                    Previous
                  </Text>
                  <Text
                    style={[styles.ratePillValue, { color: colors.foreground }]}
                  >
                    Rs.{item.oldRate.toFixed(2)}
                  </Text>
                </View>
                <Ionicons
                  name="arrow-forward"
                  size={14}
                  color={colors.mutedForeground}
                />
                <View
                  style={[
                    styles.ratePill,
                    {
                      backgroundColor:
                        dir === "up"
                          ? colors.destructive + "12"
                          : colors.success + "12",
                    },
                  ]}
                >
                  <Text style={[styles.ratePillLabel, { color: colors.mutedForeground }]}>
                    New
                  </Text>
                  <Text
                    style={[
                      styles.ratePillValue,
                      {
                        color:
                          dir === "up" ? colors.destructive : colors.success,
                      },
                    ]}
                  >
                    Rs.{item.newRate.toFixed(2)}
                  </Text>
                </View>
                <Text style={[styles.alertDate, { color: colors.mutedForeground }]}>
                  {date}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons
              name="notifications-off-outline"
              size={48}
              color={colors.mutedForeground}
            />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No price alerts
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
              Price changes will appear here automatically when you scan new bills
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
  list: { padding: 16 },
  alertCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    position: "relative",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  unreadDot: {
    position: "absolute",
    top: 14,
    right: 14,
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  alertTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  alertIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  alertInfo: { flex: 1 },
  alertName: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  alertDist: { fontSize: 12, fontFamily: "Inter_400Regular" },
  alertRight: { alignItems: "flex-end", marginRight: 16 },
  alertDiff: { fontSize: 17, fontFamily: "Inter_700Bold" },
  alertPct: { fontSize: 12, fontFamily: "Inter_500Medium" },
  alertRateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  ratePill: {
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: "center",
  },
  ratePillLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
  ratePillValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  alertDate: { flex: 1, textAlign: "right", fontSize: 11, fontFamily: "Inter_400Regular" },
  empty: {
    alignItems: "center",
    paddingTop: 80,
    paddingHorizontal: 40,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
});
