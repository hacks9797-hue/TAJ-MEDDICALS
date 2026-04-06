import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import * as Haptics from "expo-haptics";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Image,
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
import { useOcr } from "@/context/OcrContext";
import { useDatabase } from "@/context/DatabaseContext";
import ScanResultModal from "@/components/ScanResultModal";
import type { ExtractedMedicine } from "@/context/OcrContext";

export default function ScanScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { isProcessing, lastResult, error, processImage, clearResult } = useOcr();
  const { addRecords } = useDatabase();

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  async function compressForOcr(uri: string): Promise<string | null> {
    try {
      const compressed = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 2048 } }],
        {
          compress: 0.7,
          format: ImageManipulator.SaveFormat.JPEG,
          base64: true,
        }
      );
      return compressed.base64 ?? null;
    } catch {
      return null;
    }
  }

  async function handleCamera() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Camera permission is required to scan bills.");
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: "images",
      quality: 0.9,
      base64: false,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setSelectedImage(asset.uri);
      setModalVisible(true);
      const b64 = await compressForOcr(asset.uri);
      if (b64) {
        await processImage(b64, "image/jpeg");
      }
    }
  }

  async function handleGallery() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission needed", "Gallery permission is required.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images",
      quality: 0.9,
      base64: false,
      allowsEditing: false,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setSelectedImage(asset.uri);
      setModalVisible(true);
      const b64 = await compressForOcr(asset.uri);
      if (b64) {
        await processImage(b64, "image/jpeg");
      }
    }
  }

  async function handlePdf() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        Alert.alert(
          "PDF Selected",
          `${asset.name}\n\nFor best results, please take a photo of the bill instead. PDF OCR works on image-based PDFs only.`,
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Process Anyway",
              onPress: async () => {
                setModalVisible(true);
                if (asset.uri && FileSystem.documentDirectory) {
                  const b64 = await FileSystem.readAsStringAsync(asset.uri, {
                    encoding: FileSystem.EncodingType.Base64,
                  });
                  await processImage(b64, "application/pdf");
                }
              },
            },
          ]
        );
      }
    } catch {
      Alert.alert("Error", "Could not open document picker.");
    }
  }

  async function handleConfirm(medicines: ExtractedMedicine[]) {
    setModalVisible(false);
    clearResult();
    setSelectedImage(null);
    const billId = Date.now().toString();
    await addRecords(
      medicines.map((m) => ({
        medicineName: m.medicineName,
        quantity: m.quantity,
        bonusQuantity: m.bonusQuantity ?? 0,
        rate: m.rate,
        discountPercent: m.discountPercent ?? 0,
        batchNumber: m.batchNumber,
        expiryDate: m.expiryDate,
        distributorName: m.distributorName,
        dateOfPurchase: m.dateOfPurchase || new Date().toISOString().split("T")[0]!,
        advanceTax: m.advanceTax ?? 0,
        salesTax: m.salesTax ?? 0,
        furtherTax: m.furtherTax ?? 0,
        totalAmount: m.totalAmount ?? 0,
        billId,
      }))
    );
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  }

  function handleCloseModal() {
    setModalVisible(false);
    clearResult();
    setSelectedImage(null);
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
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
          Add Bill
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: bottomPad + 24 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Info Banner */}
        <View style={[styles.infoBanner, { backgroundColor: colors.secondary }]}>
          <Ionicons name="sparkles" size={20} color={colors.primary} />
          <Text style={[styles.infoText, { color: colors.primary }]}>
            AI-powered OCR extracts medicine names, rates, batch numbers, and expiry dates with high accuracy
          </Text>
        </View>

        {/* Action Cards */}
        <View style={styles.actionsGrid}>
          <ActionCard
            icon="camera"
            title="Camera"
            subtitle="Scan bill with camera"
            colors={colors}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              handleCamera();
            }}
            primary
          />
          <ActionCard
            icon="images"
            title="Gallery"
            subtitle="Upload from photos"
            colors={colors}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              handleGallery();
            }}
          />
          <ActionCard
            icon="document"
            title="PDF"
            subtitle="Upload PDF bill"
            colors={colors}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              handlePdf();
            }}
          />
        </View>

        {/* Tips */}
        <View style={[styles.tipsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.tipsTitle, { color: colors.foreground }]}>
            Tips for best results
          </Text>
          {[
            "Hold camera steady — avoid blur",
            "Ensure good lighting on the bill",
            "Capture the entire bill in frame",
            "Avoid shadows over text",
          ].map((tip, i) => (
            <View key={i} style={styles.tipRow}>
              <View style={[styles.tipDot, { backgroundColor: colors.primary }]} />
              <Text style={[styles.tipText, { color: colors.mutedForeground }]}>
                {tip}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <ScanResultModal
        visible={modalVisible}
        result={lastResult}
        isProcessing={isProcessing}
        error={error}
        onConfirm={handleConfirm}
        onClose={handleCloseModal}
      />
    </View>
  );
}

interface ActionCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  colors: ReturnType<typeof useColors>;
  onPress: () => void;
  primary?: boolean;
}

function ActionCard({ icon, title, subtitle, colors, onPress, primary }: ActionCardProps) {
  return (
    <TouchableOpacity
      style={[
        styles.actionCard,
        {
          backgroundColor: primary ? colors.primary : colors.card,
          borderColor: primary ? "transparent" : colors.border,
        },
      ]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View
        style={[
          styles.actionIconWrap,
          {
            backgroundColor: primary
              ? "rgba(255,255,255,0.2)"
              : colors.secondary,
          },
        ]}
      >
        <Ionicons
          name={icon}
          size={28}
          color={primary ? "#fff" : colors.primary}
        />
      </View>
      <Text
        style={[
          styles.actionTitle,
          { color: primary ? "#fff" : colors.foreground },
        ]}
      >
        {title}
      </Text>
      <Text
        style={[
          styles.actionSubtitle,
          { color: primary ? "rgba(255,255,255,0.75)" : colors.mutedForeground },
        ]}
      >
        {subtitle}
      </Text>
    </TouchableOpacity>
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
  },
  scroll: { padding: 16 },
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    lineHeight: 19,
  },
  actionsGrid: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  actionCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    alignItems: "center",
    gap: 8,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  actionIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  actionTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  actionSubtitle: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  tipsCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  tipsTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 2,
  },
  tipRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  tipText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
});
