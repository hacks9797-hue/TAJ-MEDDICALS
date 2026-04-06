import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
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
import { usePin } from "@/context/PinContext";
import { useDatabase } from "@/context/DatabaseContext";
import PinScreen from "@/components/PinScreen";

type SetupStep = "none" | "entering" | "confirming";

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { hasPin, setPin, removePin } = usePin();
  const { clearAllData, records, getAllMedicineNames } = useDatabase();
  const [setupStep, setSetupStep] = useState<SetupStep>("none");
  const [newPinTemp, setNewPinTemp] = useState("");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  function handlePinToggle() {
    if (hasPin) {
      Alert.alert("Remove PIN", "Are you sure you want to remove the PIN lock?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => removePin(),
        },
      ]);
    } else {
      setSetupStep("entering");
    }
  }

  function handleClearData() {
    Alert.alert(
      "Clear All Data",
      `This will delete all ${records.length} records and ${getAllMedicineNames().length} medicines permanently. This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Everything",
          style: "destructive",
          onPress: () => clearAllData(),
        },
      ]
    );
  }

  if (setupStep === "entering") {
    return (
      <PinScreen
        mode="setup"
        title="Set New PIN"
        subtitle="Enter a 4-digit PIN to secure your data"
        onSetup={(pin) => {
          setNewPinTemp(pin);
          setSetupStep("confirming");
        }}
      />
    );
  }

  if (setupStep === "confirming") {
    return (
      <PinScreen
        mode="confirm"
        title="Confirm PIN"
        subtitle="Enter the PIN again to confirm"
        setupPin={newPinTemp}
        onSuccess={() => {
          setPin(newPinTemp);
          setSetupStep("none");
        }}
        onSetup={() => {}}
      />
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
          Settings
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: bottomPad + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Stats */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            DATABASE
          </Text>
          <SettingsRow
            icon="medkit"
            label="Medicines"
            value={String(getAllMedicineNames().length)}
            colors={colors}
          />
          <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
          <SettingsRow
            icon="document-text"
            label="Total Records"
            value={String(records.length)}
            colors={colors}
          />
        </View>

        {/* Security */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            SECURITY
          </Text>
          <SettingsRow
            icon="lock-closed"
            label="PIN Lock"
            value={hasPin ? "Enabled" : "Disabled"}
            valueColor={hasPin ? colors.success : colors.mutedForeground}
            onPress={handlePinToggle}
            showArrow
            colors={colors}
          />
        </View>

        {/* App Info */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            APP INFO
          </Text>
          <SettingsRow
            icon="shield-checkmark"
            label="Data Storage"
            value="Local only"
            colors={colors}
          />
          <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
          <SettingsRow
            icon="cloud-offline"
            label="Cloud Sync"
            value="Disabled"
            colors={colors}
          />
          <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
          <SettingsRow
            icon="sparkles"
            label="AI OCR"
            value="Enabled"
            valueColor={colors.success}
            colors={colors}
          />
          <View style={[styles.rowDivider, { backgroundColor: colors.border }]} />
          <SettingsRow
            icon="information-circle"
            label="Version"
            value="1.0.0"
            colors={colors}
          />
        </View>

        {/* Danger Zone */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.destructive + "30" }]}>
          <Text style={[styles.sectionTitle, { color: colors.destructive }]}>
            DANGER ZONE
          </Text>
          <TouchableOpacity style={styles.dangerRow} onPress={handleClearData}>
            <Ionicons name="trash" size={18} color={colors.destructive} />
            <Text style={[styles.dangerText, { color: colors.destructive }]}>
              Clear All Data
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

interface RowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  valueColor?: string;
  onPress?: () => void;
  showArrow?: boolean;
  colors: ReturnType<typeof useColors>;
}

function SettingsRow({ icon, label, value, valueColor, onPress, showArrow, colors }: RowProps) {
  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper
      style={styles.row}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.rowIcon, { backgroundColor: colors.secondary }]}>
        <Ionicons name={icon} size={17} color={colors.primary} />
      </View>
      <Text style={[styles.rowLabel, { color: colors.foreground }]}>{label}</Text>
      {value && (
        <Text style={[styles.rowValue, { color: valueColor ?? colors.mutedForeground }]}>
          {value}
        </Text>
      )}
      {showArrow && (
        <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
      )}
    </Wrapper>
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
  scroll: { padding: 16, gap: 16 },
  section: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
    paddingHorizontal: 16,
    paddingBottom: 4,
    paddingTop: 12,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    marginBottom: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 11,
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
  rowValue: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  rowDivider: { height: 1, marginLeft: 44 },
  dangerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
  },
  dangerText: {
    fontSize: 15,
    fontFamily: "Inter_500Medium",
  },
});
