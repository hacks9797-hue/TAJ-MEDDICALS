import { router, useLocalSearchParams } from "expo-router";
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
import type { MedicineRecord } from "@/context/DatabaseContext";

export default function MedicineProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { name } = useLocalSearchParams<{ name: string }>();
  const { getMedicineProfile } = useDatabase();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const profile = getMedicineProfile(decodeURIComponent(name ?? ""));
  const [activeTab, setActiveTab] = useState<"history" | "distributors">("history");

  if (!profile) {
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
            Medicine Profile
          </Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.notFound}>
          <Text style={[styles.notFoundText, { color: colors.mutedForeground }]}>
            Medicine not found
          </Text>
        </View>
      </View>
    );
  }

  const changeDir =
    profile.previousRate !== null
      ? profile.latestRate > profile.previousRate
        ? "up"
        : "down"
      : null;

  const changePercent =
    profile.previousRate !== null && profile.previousRate !== 0
      ? (((profile.latestRate - profile.previousRate) / profile.previousRate) * 100).toFixed(1)
      : null;

  const distributorSummary = profile.distributors.map((dist) => {
    const distRecords = profile.records.filter((r) => r.distributorName === dist);
    const rates = distRecords.map((r) => r.rate);
    const avgRate = rates.reduce((a, b) => a + b, 0) / rates.length;
    const totalBonus = distRecords.reduce((s, r) => s + (r.bonusQuantity ?? 0), 0);
    return { dist, count: distRecords.length, avgRate, totalBonus };
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad + 8,
            borderBottomColor: colors.border,
            backgroundColor: colors.primary,
          },
        ]}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: "#fff" }]} numberOfLines={1}>
          {profile.medicineName}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Rate Hero */}
      <View style={[styles.rateHero, { backgroundColor: colors.primary }]}>
        <Text style={styles.rateCurrent}>Rs.{profile.latestRate.toFixed(2)}</Text>
        <Text style={styles.rateLabel}>Current Rate per unit</Text>
        {profile.latestDiscountPercent > 0 && (
          <View style={styles.discountBadge}>
            <Ionicons name="pricetag" size={12} color="#A7F3D0" />
            <Text style={styles.discountBadgeText}>
              {profile.latestDiscountPercent.toFixed(1)}% discount
            </Text>
          </View>
        )}
        {changeDir && profile.previousRate !== null && (
          <View
            style={[
              styles.changeBadge,
              {
                backgroundColor:
                  changeDir === "up"
                    ? "rgba(239,68,68,0.2)"
                    : "rgba(34,197,94,0.2)",
              },
            ]}
          >
            <Ionicons
              name={changeDir === "up" ? "trending-up" : "trending-down"}
              size={14}
              color={changeDir === "up" ? "#FFCDD2" : "#A7F3D0"}
            />
            <Text
              style={[
                styles.changeText,
                { color: changeDir === "up" ? "#FFCDD2" : "#A7F3D0" },
              ]}
            >
              {changeDir === "up" ? "+" : ""}
              {changePercent}% (was Rs.{profile.previousRate.toFixed(2)})
            </Text>
          </View>
        )}
      </View>

      {/* Stats Row */}
      <View
        style={[
          styles.statsRow,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <StatItem
          label="Purchases"
          value={String(profile.records.length)}
          colors={colors}
        />
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <StatItem
          label="Distributors"
          value={String(profile.distributors.length)}
          colors={colors}
        />
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <StatItem
          label="Qty Total"
          value={String(profile.records.reduce((s, r) => s + r.quantity, 0))}
          colors={colors}
        />
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <StatItem
          label="Bonus Total"
          value={String(profile.records.reduce((s, r) => s + (r.bonusQuantity ?? 0), 0))}
          colors={colors}
        />
      </View>

      {/* Tabs */}
      <View style={[styles.tabs, { borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === "history" && {
              borderBottomColor: colors.primary,
              borderBottomWidth: 2,
            },
          ]}
          onPress={() => setActiveTab("history")}
        >
          <Text
            style={[
              styles.tabText,
              {
                color:
                  activeTab === "history" ? colors.primary : colors.mutedForeground,
              },
            ]}
          >
            Purchase History
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === "distributors" && {
              borderBottomColor: colors.primary,
              borderBottomWidth: 2,
            },
          ]}
          onPress={() => setActiveTab("distributors")}
        >
          <Text
            style={[
              styles.tabText,
              {
                color:
                  activeTab === "distributors"
                    ? colors.primary
                    : colors.mutedForeground,
              },
            ]}
          >
            Distributors
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === "history" ? (
        <FlatList
          data={profile.records}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 24 }}
          renderItem={({ item }) => <RecordCard record={item} colors={colors} />}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <FlatList
          data={distributorSummary}
          keyExtractor={(d) => d.dist}
          contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 24 }}
          renderItem={({ item }) => (
            <View
              style={[
                styles.distCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={[styles.distIcon, { backgroundColor: colors.secondary }]}>
                <Ionicons name="business" size={20} color={colors.primary} />
              </View>
              <View style={styles.distInfo}>
                <Text style={[styles.distName, { color: colors.foreground }]}>
                  {item.dist}
                </Text>
                <Text style={[styles.distMeta, { color: colors.mutedForeground }]}>
                  {item.count} purchase{item.count !== 1 ? "s" : ""} · avg Rs.
                  {item.avgRate.toFixed(2)}
                  {item.totalBonus > 0 ? ` · ${item.totalBonus} bonus units` : ""}
                </Text>
              </View>
            </View>
          )}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

function RecordCard({
  record,
  colors,
}: {
  record: MedicineRecord;
  colors: ReturnType<typeof useColors>;
}) {
  const totalTax =
    (record.advanceTax ?? 0) + (record.salesTax ?? 0) + (record.furtherTax ?? 0);

  return (
    <View
      style={[
        styles.recordCard,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.recordTop}>
        <View style={styles.recordLeft}>
          <Text style={[styles.recordBatch, { color: colors.foreground }]}>
            Batch: {record.batchNumber || "N/A"}
          </Text>
          <Text style={[styles.recordDist, { color: colors.mutedForeground }]}>
            {record.distributorName}
          </Text>
        </View>
        <View style={styles.recordRight}>
          <Text style={[styles.recordRate, { color: colors.primary }]}>
            Rs.{record.rate.toFixed(2)}
          </Text>
          <Text style={[styles.recordQty, { color: colors.mutedForeground }]}>
            {record.bonusQuantity > 0
              ? `${record.quantity}+${record.bonusQuantity} free`
              : `x${record.quantity} units`}
          </Text>
        </View>
      </View>

      {/* Discount & Tax row */}
      {((record.discountPercent ?? 0) > 0 || totalTax > 0) && (
        <View style={styles.recordBadgeRow}>
          {(record.discountPercent ?? 0) > 0 && (
            <View
              style={[
                styles.badge,
                { backgroundColor: colors.primary + "18", borderColor: colors.primary + "44" },
              ]}
            >
              <Ionicons name="pricetag-outline" size={10} color={colors.primary} />
              <Text style={[styles.badgeText, { color: colors.primary }]}>
                {Number(record.discountPercent).toFixed(1)}% off
              </Text>
            </View>
          )}
          {(record.advanceTax ?? 0) > 0 && (
            <View
              style={[
                styles.badge,
                { backgroundColor: colors.muted, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.badgeText, { color: colors.mutedForeground }]}>
                Adv.Tax Rs.{record.advanceTax.toFixed(2)}
              </Text>
            </View>
          )}
          {(record.salesTax ?? 0) > 0 && (
            <View
              style={[
                styles.badge,
                { backgroundColor: colors.muted, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.badgeText, { color: colors.mutedForeground }]}>
                GST Rs.{record.salesTax.toFixed(2)}
              </Text>
            </View>
          )}
          {(record.furtherTax ?? 0) > 0 && (
            <View
              style={[
                styles.badge,
                { backgroundColor: colors.muted, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.badgeText, { color: colors.mutedForeground }]}>
                Further Rs.{record.furtherTax.toFixed(2)}
              </Text>
            </View>
          )}
        </View>
      )}

      <View style={[styles.recordDivider, { backgroundColor: colors.border }]} />
      <View style={styles.recordBottom}>
        <View style={styles.recordMeta}>
          <Ionicons name="calendar-outline" size={12} color={colors.mutedForeground} />
          <Text style={[styles.recordMetaText, { color: colors.mutedForeground }]}>
            {record.dateOfPurchase}
          </Text>
        </View>
        <View style={styles.recordMeta}>
          <Ionicons name="time-outline" size={12} color={colors.mutedForeground} />
          <Text style={[styles.recordMetaText, { color: colors.mutedForeground }]}>
            Exp: {record.expiryDate || "N/A"}
          </Text>
        </View>
        {(record.totalAmount ?? 0) > 0 && (
          <View style={styles.recordMeta}>
            <Ionicons name="receipt-outline" size={12} color={colors.mutedForeground} />
            <Text style={[styles.recordMetaText, { color: colors.mutedForeground }]}>
              Total Rs.{record.totalAmount.toFixed(2)}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

function StatItem({
  label,
  value,
  colors,
}: {
  label: string;
  value: string;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={styles.statItem}>
      <Text style={[styles.statValue, { color: colors.foreground }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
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
  headerTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
    textAlign: "center",
  },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center" },
  notFoundText: { fontSize: 16, fontFamily: "Inter_400Regular" },
  rateHero: {
    alignItems: "center",
    paddingVertical: 20,
    paddingBottom: 28,
    paddingHorizontal: 20,
  },
  rateCurrent: { fontSize: 44, fontFamily: "Inter_700Bold", color: "#fff" },
  rateLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.7)",
    marginTop: 2,
  },
  discountBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
    backgroundColor: "rgba(34,197,94,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  discountBadgeText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    color: "#A7F3D0",
  },
  changeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    marginTop: 8,
  },
  changeText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  statsRow: {
    flexDirection: "row",
    borderWidth: 1,
    marginHorizontal: 16,
    marginTop: -14,
    borderRadius: 12,
    overflow: "hidden",
  },
  statItem: { flex: 1, alignItems: "center", paddingVertical: 12 },
  statValue: { fontSize: 16, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 2 },
  statDivider: { width: 1 },
  tabs: { flexDirection: "row", borderBottomWidth: 1, marginTop: 12 },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  recordCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
  },
  recordTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  recordLeft: { flex: 1, marginRight: 8 },
  recordBatch: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  recordDist: { fontSize: 12, fontFamily: "Inter_400Regular" },
  recordRight: { alignItems: "flex-end" },
  recordRate: { fontSize: 17, fontFamily: "Inter_700Bold" },
  recordQty: { fontSize: 12, fontFamily: "Inter_400Regular" },
  recordBadgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  badgeText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  recordDivider: { height: 1, marginVertical: 10 },
  recordBottom: { flexDirection: "row", gap: 12, flexWrap: "wrap" },
  recordMeta: { flexDirection: "row", alignItems: "center", gap: 4 },
  recordMetaText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  distCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
  },
  distIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  distInfo: { flex: 1 },
  distName: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  distMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },
});
