import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import type { ExtractedMedicine, OcrResult } from "@/context/OcrContext";

interface ScanResultModalProps {
  visible: boolean;
  result: OcrResult | null;
  isProcessing: boolean;
  error: string | null;
  onConfirm: (medicines: ExtractedMedicine[]) => void;
  onClose: () => void;
}

export default function ScanResultModal({
  visible,
  result,
  isProcessing,
  error,
  onConfirm,
  onClose,
}: ScanResultModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [editedMedicines, setEditedMedicines] = useState<ExtractedMedicine[]>([]);
  const [editingIdx, setEditingIdx] = useState<number | null>(null);

  React.useEffect(() => {
    if (result?.medicines) {
      setEditedMedicines(result.medicines.map((m) => ({ ...m })));
    }
  }, [result]);

  function updateField(idx: number, field: keyof ExtractedMedicine, value: string | number) {
    setEditedMedicines((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [field]: value } : m))
    );
  }

  function removeItem(idx: number) {
    setEditedMedicines((prev) => prev.filter((_, i) => i !== idx));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }

  function handleConfirm() {
    if (editedMedicines.length === 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onConfirm(editedMedicines);
  }

  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const topPad = Platform.OS === "web" ? 67 : insets.top;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={[
          styles.container,
          { backgroundColor: colors.background, paddingTop: topPad },
        ]}
      >
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            Extracted Data
          </Text>
          <View style={{ width: 36 }} />
        </View>

        {isProcessing && (
          <View style={styles.processingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.processingText, { color: colors.mutedForeground }]}>
              Analyzing bill with AI...
            </Text>
            <Text style={[styles.processingSubtext, { color: colors.mutedForeground }]}>
              Extracting medicine names, rates, batch numbers...
            </Text>
          </View>
        )}

        {error && !isProcessing && (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={40} color={colors.destructive} />
            <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
            <TouchableOpacity
              style={[styles.retryBtn, { backgroundColor: colors.primary }]}
              onPress={onClose}
            >
              <Text style={styles.retryBtnText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        )}

        {result && !isProcessing && !error && (
          <>
            <View style={[styles.summaryBar, { backgroundColor: colors.secondary }]}>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: colors.primary }]}>
                  {editedMedicines.length}
                </Text>
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>
                  Medicines
                </Text>
              </View>
              <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: colors.primary }]}>
                  {Math.round(result.confidence * 100)}%
                </Text>
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>
                  Confidence
                </Text>
              </View>
              <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
              <View style={styles.summaryItem}>
                <Text
                  style={[styles.summaryValue, { color: colors.primary }]}
                  numberOfLines={1}
                >
                  {result.medicines[0]?.distributorName?.split(" ")[0] ?? "N/A"}
                </Text>
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>
                  Distributor
                </Text>
              </View>
            </View>

            <Text style={[styles.reviewHint, { color: colors.mutedForeground }]}>
              Review and edit extracted data before saving
            </Text>

            <ScrollView
              style={styles.list}
              contentContainerStyle={{ paddingBottom: bottomPad + 80 }}
              showsVerticalScrollIndicator={false}
            >
              {editedMedicines.map((med, idx) => (
                <MedicineEditCard
                  key={idx}
                  idx={idx}
                  medicine={med}
                  isEditing={editingIdx === idx}
                  onEdit={() => setEditingIdx(editingIdx === idx ? null : idx)}
                  onRemove={() => removeItem(idx)}
                  onChange={(field, val) => updateField(idx, field, val)}
                  colors={colors}
                />
              ))}
            </ScrollView>

            <View
              style={[
                styles.footer,
                {
                  borderTopColor: colors.border,
                  paddingBottom: bottomPad + 8,
                  backgroundColor: colors.background,
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.confirmBtn,
                  {
                    backgroundColor:
                      editedMedicines.length > 0
                        ? colors.primary
                        : colors.muted,
                  },
                ]}
                onPress={handleConfirm}
                disabled={editedMedicines.length === 0}
              >
                <Ionicons name="checkmark-circle" size={20} color="#fff" />
                <Text style={styles.confirmBtnText}>
                  Save {editedMedicines.length} Record
                  {editedMedicines.length !== 1 ? "s" : ""}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}

interface CardProps {
  idx: number;
  medicine: ExtractedMedicine;
  isEditing: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onChange: (field: keyof ExtractedMedicine, val: string | number) => void;
  colors: ReturnType<typeof useColors>;
}

function MedicineEditCard({
  idx,
  medicine,
  isEditing,
  onEdit,
  onRemove,
  onChange,
  colors,
}: CardProps) {
  return (
    <View
      style={[
        styles.editCard,
        {
          backgroundColor: colors.card,
          borderColor: isEditing ? colors.primary : colors.border,
        },
      ]}
    >
      <View style={styles.editCardHeader}>
        <View style={[styles.idxBadge, { backgroundColor: colors.primary }]}>
          <Text style={styles.idxText}>{idx + 1}</Text>
        </View>
        <Text
          style={[styles.editCardName, { color: colors.foreground }]}
          numberOfLines={1}
        >
          {medicine.medicineName || "Unknown"}
        </Text>
        <TouchableOpacity onPress={onEdit} style={styles.editBtn}>
          <Ionicons
            name={isEditing ? "chevron-up" : "create-outline"}
            size={18}
            color={colors.primary}
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={onRemove} style={styles.deleteBtn}>
          <Ionicons name="trash-outline" size={18} color={colors.destructive} />
        </TouchableOpacity>
      </View>

      <View style={styles.quickInfo}>
        <InfoChip label="Qty" value={String(medicine.quantity)} colors={colors} />
        <InfoChip
          label="Rate"
          value={`₹${Number(medicine.rate).toFixed(2)}`}
          colors={colors}
        />
        <InfoChip label="Batch" value={medicine.batchNumber} colors={colors} />
        <InfoChip label="Expiry" value={medicine.expiryDate} colors={colors} />
      </View>

      {isEditing && (
        <View style={styles.editFields}>
          <EditField
            label="Medicine Name"
            value={medicine.medicineName}
            onChangeText={(v) => onChange("medicineName", v)}
            colors={colors}
          />
          <View style={styles.editRow}>
            <EditField
              label="Quantity"
              value={String(medicine.quantity)}
              onChangeText={(v) => onChange("quantity", parseInt(v) || 0)}
              keyboardType="numeric"
              colors={colors}
              flex
            />
            <EditField
              label="Rate (₹)"
              value={String(medicine.rate)}
              onChangeText={(v) => onChange("rate", parseFloat(v) || 0)}
              keyboardType="decimal-pad"
              colors={colors}
              flex
            />
          </View>
          <View style={styles.editRow}>
            <EditField
              label="Batch No."
              value={medicine.batchNumber}
              onChangeText={(v) => onChange("batchNumber", v)}
              colors={colors}
              flex
            />
            <EditField
              label="Expiry"
              value={medicine.expiryDate}
              onChangeText={(v) => onChange("expiryDate", v)}
              colors={colors}
              flex
            />
          </View>
          <EditField
            label="Distributor"
            value={medicine.distributorName}
            onChangeText={(v) => onChange("distributorName", v)}
            colors={colors}
          />
        </View>
      )}
    </View>
  );
}

function InfoChip({
  label,
  value,
  colors,
}: {
  label: string;
  value: string;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={[styles.chip, { backgroundColor: colors.muted }]}>
      <Text style={[styles.chipLabel, { color: colors.mutedForeground }]}>
        {label}
      </Text>
      <Text
        style={[styles.chipValue, { color: colors.foreground }]}
        numberOfLines={1}
      >
        {value || "—"}
      </Text>
    </View>
  );
}

function EditField({
  label,
  value,
  onChangeText,
  keyboardType = "default",
  colors,
  flex,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  keyboardType?: string;
  colors: ReturnType<typeof useColors>;
  flex?: boolean;
}) {
  return (
    <View style={[styles.editFieldWrap, flex && { flex: 1 }]}>
      <Text style={[styles.editFieldLabel, { color: colors.mutedForeground }]}>
        {label}
      </Text>
      <TextInput
        style={[
          styles.editFieldInput,
          { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.background },
        ]}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType as any}
        placeholderTextColor={colors.mutedForeground}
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
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  closeBtn: { padding: 4 },
  headerTitle: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
  },
  processingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingHorizontal: 40,
  },
  processingText: {
    fontSize: 17,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  processingSubtext: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    paddingHorizontal: 40,
  },
  errorText: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    textAlign: "center",
  },
  retryBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  retryBtnText: {
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
  },
  summaryBar: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 14,
  },
  summaryItem: { flex: 1, alignItems: "center" },
  summaryValue: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  summaryLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  summaryDivider: { width: 1, height: "100%" },
  reviewHint: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginTop: 8,
    marginBottom: 4,
  },
  list: { flex: 1, paddingHorizontal: 16, paddingTop: 8 },
  editCard: {
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 12,
    marginBottom: 10,
  },
  editCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  idxBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  idxText: { color: "#fff", fontSize: 12, fontFamily: "Inter_700Bold" },
  editCardName: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  editBtn: { padding: 4 },
  deleteBtn: { padding: 4 },
  quickInfo: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  chipLabel: { fontSize: 10, fontFamily: "Inter_500Medium" },
  chipValue: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  editFields: { marginTop: 12, gap: 8 },
  editRow: { flexDirection: "row", gap: 8 },
  editFieldWrap: {},
  editFieldLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    marginBottom: 4,
  },
  editFieldInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
  },
  confirmBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 15,
    borderRadius: 12,
  },
  confirmBtnText: {
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
  },
});
