import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useMemo } from "react";
import {
  Platform,
  ScrollView,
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

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { getAllMedicineNames, getMedicineProfile, priceAlerts, records, unseenAlertCount } =
    useDatabase();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const allNames = getAllMedicineNames();
  const recentProfiles = useMemo(() => {
    return allNames
      .slice(0, 5)
      .map((n) => getMedicineProfile(n))
      .filter(Boolean) as ReturnType<typeof getMedicineProfile>[];
  }, [allNames]);

  const priceChangeCount = priceAlerts.filter((a) => !a.seen).length;

  function handleScan() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push("/scan");
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: topPad + 16, backgroundColor: colors.primary },
        ]}
      >
        <View>
          <Text style={styles.headerGreeting}>PharmaScan</Text>
          <Text style={styles.headerSub}>
            {allNames.length} medicines · {records.length} records
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push("/settings")}
          style={styles.headerAction}
        >
          <Ionicons name="settings-outline" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: bottomPad + 90 },
        ]}
      >
        {/* Scan Button */}
        <TouchableOpacity
          style={[styles.scanBtn, { backgroundColor: colors.primary }]}
          onPress={handleScan}
          activeOpacity={0.85}
        >
          <View style={styles.scanBtnIcon}>
            <Ionicons name="camera" size={28} color="#fff" />
          </View>
          <View style={styles.scanBtnText}>
            <Text style={styles.scanBtnTitle}>Scan / Upload Bill</Text>
            <Text style={styles.scanBtnSub}>
              Camera or gallery · PDF or image
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.7)" />
        </TouchableOpacity>

        {/* Quick Stats */}
        <View style={styles.statsRow}>
          <StatCard
            label="Medicines"
            value={String(allNames.length)}
            icon="medkit"
            colors={colors}
            onPress={() => router.push("/medicines")}
          />
          <StatCard
            label="Records"
            value={String(records.length)}
            icon="document-text"
            colors={colors}
          />
          <StatCard
            label="Alerts"
            value={String(unseenAlertCount)}
            icon="notifications"
            colors={colors}
            badge={unseenAlertCount > 0}
            onPress={() => router.push("/alerts")}
          />
        </View>

        {/* Price Alerts Banner */}
        {priceChangeCount > 0 && (
          <TouchableOpacity
            style={[
              styles.alertBanner,
              { backgroundColor: colors.warning + "18", borderColor: colors.warning + "40" },
            ]}
            onPress={() => router.push("/alerts")}
            activeOpacity={0.8}
          >
            <Ionicons name="alert-circle" size={20} color={colors.warning} />
            <Text style={[styles.alertBannerText, { color: colors.warning }]}>
              {priceChangeCount} price change
              {priceChangeCount !== 1 ? "s" : ""} detected
            </Text>
            <Ionicons name="chevron-forward" size={16} color={colors.warning} />
          </TouchableOpacity>
        )}

        {/* Search Button */}
        <TouchableOpacity
          style={[styles.searchBar, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => router.push("/search")}
          activeOpacity={0.8}
        >
          <Ionicons name="search" size={18} color={colors.mutedForeground} />
          <Text style={[styles.searchPlaceholder, { color: colors.mutedForeground }]}>
            Search medicine by name...
          </Text>
        </TouchableOpacity>

        {/* Recent Medicines */}
        {recentProfiles.length > 0 && (
          <View>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
                Recent Medicines
              </Text>
              <TouchableOpacity onPress={() => router.push("/medicines")}>
                <Text style={[styles.seeAll, { color: colors.primary }]}>See all</Text>
              </TouchableOpacity>
            </View>
            {recentProfiles.map((profile) =>
              profile ? (
                <MedicineCard
                  key={profile.medicineName}
                  profile={profile}
                  compact
                  onPress={() =>
                    router.push({
                      pathname: "/medicine/[name]",
                      params: { name: profile.medicineName },
                    })
                  }
                />
              ) : null
            )}
          </View>
        )}

        {/* Empty State */}
        {allNames.length === 0 && (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.secondary }]}>
              <Ionicons name="document-text-outline" size={48} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No bills scanned yet
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.mutedForeground }]}>
              Tap "Scan / Upload Bill" to get started. The AI will extract all medicine data automatically.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  colors: ReturnType<typeof useColors>;
  badge?: boolean;
  onPress?: () => void;
}

function StatCard({ label, value, icon, colors, badge, onPress }: StatCardProps) {
  return (
    <TouchableOpacity
      style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.75 : 1}
    >
      <View style={[styles.statIconWrap, { backgroundColor: colors.secondary }]}>
        <Ionicons name={icon} size={18} color={colors.primary} />
        {badge && (
          <View style={[styles.statBadge, { backgroundColor: colors.warning }]} />
        )}
      </View>
      <Text style={[styles.statValue, { color: colors.foreground }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerGreeting: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    color: "#fff",
  },
  headerSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.75)",
    marginTop: 2,
  },
  headerAction: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  scanBtn: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    shadowColor: "#00897B",
    shadowOpacity: 0.3,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  scanBtnIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  scanBtnText: { flex: 1 },
  scanBtnTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  scanBtnSub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.75)",
    marginTop: 2,
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    alignItems: "center",
    gap: 4,
  },
  statIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
    position: "relative",
  },
  statBadge: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: "#fff",
  },
  statValue: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  alertBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    marginBottom: 12,
  },
  alertBannerText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 13,
    marginBottom: 20,
  },
  searchPlaceholder: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  seeAll: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  emptyState: {
    alignItems: "center",
    marginTop: 40,
    paddingHorizontal: 30,
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
});
