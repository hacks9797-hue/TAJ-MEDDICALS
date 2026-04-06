import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  ActivityIndicator,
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

  const billSummary = result?.billSummary;
  const totalTax =
    (billSummary?.advanceTax ?? 0) +
    (billSummary?.salesTax ?? 0) +
    (billSummary?.furtherTax ?? 0);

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
              Extracting medicines, rates, discounts, taxes...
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
            {/* Summary bar */}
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
                <Text style={[styles.summaryValue, { color: colors.primary }]} numberOfLines={1}>
                  {billSummary?.totalAmount
                    ? `Rs.${billSummary.totalAmount.toFixed(0)}`
                    : "N/A"}
                </Text>
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>
                  Bill Total
                </Text>
              </View>
            </View>

            {/* Bill-level tax summary */}
            {totalTax > 0 && (
              <View style={[styles.taxBanner, { backgroundColor: colors.muted }]}>
                <Text style={[styles.taxBannerTitle, { color: colors.foreground }]}>
                  Bill Taxes
                </Text>
                <View style={styles.taxRow}>
                  {(billSummary?.advanceTax ?? 0) > 0 && (
                    <TaxChip label="Advance Tax" value={billSummary!.advanceTax} colors={colors} />
                  )}
                  {(billSummary?.salesTax ?? 0) > 0 && (
                    <TaxChip label="Sales Tax" value={billSummary!.salesTax} colors={colors} />
                  )}
                  {(billSummary?.furtherTax ?? 0) > 0 && (
                    <TaxChip label="Further Tax" value={billSummary!.furtherTax} colors={colors} />
                  )}
                </View>
              </View>
            )}

            <Text style={[styles.reviewHint, { color: colors.mutedForeground }]}>
              Tap edit icon to review and correct extracted data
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
                      editedMedicines.length > 0 ? colors.primary : colors.muted,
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

function TaxChip({
  label,
  value,
  colors,
}: {
  label: string;
  value: number;
  colors: ReturnType<typeof useColors>;
}) {
  return (
    <View style={[styles.taxChip, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.taxChipLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.taxChipValue, { color: colors.foreground }]}>
        Rs.{value.toFixed(2)}
      </Text>
    </View>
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

      {/* Quick chips row 1: core info */}
      <View style={styles.quickInfo}>
        <InfoChip
          label="Qty"
          value={
            medicine.bonusQuantity > 0
              ? `${medicine.quantity}+${medicine.bonusQuantity}`
              : String(medicine.quantity)
          }
          colors={colors}
        />
        <InfoChip
          label="Rate"
          value={`Rs.${Number(medicine.rate).toFixed(2)}`}
          colors={colors}
        />
        {medicine.discountPercent > 0 && (
          <InfoChip
            label="Discount"
            value={`${Number(medicine.discountPercent).toFixed(1)}%`}
            colors={colors}
            highlight
          />
        )}
        <InfoChip label="Batch" value={medicine.batchNumber} colors={colors} />
        <InfoChip label="Expiry" value={medicine.expiryDate} colors={colors} />
      </View>

      {/* Tax chips row if any */}
      {(medicine.advanceTax > 0 || medicine.salesTax > 0 || medicine.furtherTax > 0) && (
        <View style={[styles.quickInfo, { marginTop: 4 }]}>
          {medicine.advanceTax > 0 && (
            <InfoChip label="Adv.Tax" value={`Rs.${medicine.advanceTax.toFixed(2)}`} colors={colors} />
          )}
          {medicine.salesTax > 0 && (
            <InfoChip label="Sales Tax" value={`Rs.${medicine.salesTax.toFixed(2)}`} colors={colors} />
          )}
          {medicine.furtherTax > 0 && (
            <InfoChip label="Further Tax" value={`Rs.${medicine.furtherTax.toFixed(2)}`} colors={colors} />
          )}
          {medicine.totalAmount > 0 && (
            <InfoChip label="Total" value={`Rs.${medicine.totalAmount.toFixed(2)}`} colors={colors} />
          )}
        </View>
      )}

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
              label="Bonus Qty (Free)"
              value={String(medicine.bonusQuantity)}
              onChangeText={(v) => onChange("bonusQuantity", parseInt(v) || 0)}
              keyboardType="numeric"
              colors={colors}
              flex
            />
          </View>
          <View style={styles.editRow}>
            <EditField
              label="Rate (Rs.)"
              value={String(medicine.rate)}
              onChangeText={(v) => onChange("rate", parseFloat(v) || 0)}
              keyboardType="decimal-pad"
              colors={colors}
              flex
            />
            <EditField
              label="Discount %"
              value={String(medicine.discountPercent)}
              onChangeText={(v) => onChange("discountPercent", parseFloat(v) || 0)}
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
          <View style={styles.editRow}>
            <EditField
              label="Advance Tax (Rs.)"
              value={String(medicine.advanceTax)}
              onChangeText={(v) => onChange("advanceTax", parseFloat(v) || 0)}
              keyboardType="decimal-pad"
              colors={colors}
              flex
            />
            <EditField
              label="Sales Tax (Rs.)"
              value={String(medicine.salesTax)}
              onChangeText={(v) => onChange("salesTax", parseFloat(v) || 0)}
              keyboardType="decimal-pad"
              colors={colors}
              flex
            />
          </View>
          <View style={styles.editRow}>
            <EditField
              label="Further Tax (Rs.)"
              value={String(medicine.furtherTax)}
              onChangeText={(v) => onChange("furtherTax", parseFloat(v) || 0)}
              keyboardType="decimal-pad"
              colors={colors}
              flex
            />
            <EditField
              label="Total Amount (Rs.)"
              value={String(medicine.totalAmount)}
              onChangeText={(v) => onChange("totalAmount", parseFloat(v) || 0)}
              keyboardType="decimal-pad"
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
  highlight,
}: {
  label: string;
  value: string;
  colors: ReturnType<typeof useColors>;
  highlight?: boolean;
}) {
  return (
    <View
      style={[
        styles.chip,
        {
          backgroundColor: highlight ? colors.primary + "22" : colors.muted,
          borderWidth: highlight ? 1 : 0,
          borderColor: highlight ? colors.primary : "transparent",
        },
      ]}
    >
      <Text style={[styles.chipLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text
        style={[
          styles.chipValue,
          { color: highlight ? colors.primary : colors.foreground },
        ]}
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
          {
            borderColor: colors.border,
            color: colors.foreground,
            backgroundColor: colors.background,
          },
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
  headerTitle: { fontSize: 17, fontFamily: "Inter_600SemiBold" },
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
  retryBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  retryBtnText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 15 },
  summaryBar: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    padding: 14,
  },
  summaryItem: { flex: 1, alignItems: "center" },
  summaryValue: { fontSize: 20, fontFamily: "Inter_700Bold" },
  summaryLabel: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  summaryDivider: { width: 1, height: "100%" },
  taxBanner: {
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 10,
    padding: 10,
  },
  taxBannerTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 6,
  },
  taxRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  taxChip: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  taxChipLabel: { fontSize: 10, fontFamily: "Inter_500Medium" },
  taxChipValue: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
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
  editCardName: { flex: 1, fontSize: 15, fontFamily: "Inter_600SemiBold" },
  editBtn: { padding: 4 },
  deleteBtn: { padding: 4 },
  quickInfo: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  chipLabel: { fontSize: 10, fontFamily: "Inter_500Medium" },
  chipValue: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  editFields: { marginTop: 12, gap: 8 },
  editRow: { flexDirection: "row", gap: 8 },
  editFieldWrap: {},
  editFieldLabel: { fontSize: 11, fontFamily: "Inter_500Medium", marginBottom: 4 },
  editFieldInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  footer: { padding: 16, borderTopWidth: 1 },
  confirmBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 15,
    borderRadius: 12,
  },
  confirmBtnText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 16 },
});
