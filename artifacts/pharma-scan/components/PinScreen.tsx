import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { usePin } from "@/context/PinContext";
import { Ionicons } from "@expo/vector-icons";

const PIN_LENGTH = 4;

const KEYPAD = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  ["", "0", "⌫"],
];

interface PinScreenProps {
  mode: "verify" | "setup" | "confirm";
  onSuccess?: () => void;
  onSetup?: (pin: string) => void;
  setupPin?: string;
  title?: string;
  subtitle?: string;
}

export default function PinScreen({
  mode,
  onSuccess,
  onSetup,
  setupPin,
  title,
  subtitle,
}: PinScreenProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { verifyPin } = usePin();
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  useEffect(() => {
    if (pin.length === PIN_LENGTH) {
      handleComplete(pin);
    }
  }, [pin]);

  async function handleComplete(enteredPin: string) {
    if (mode === "verify") {
      const ok = await verifyPin(enteredPin);
      if (ok) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onSuccess?.();
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setError("Incorrect PIN. Try again.");
        shake();
        setPin("");
      }
    } else if (mode === "setup") {
      onSetup?.(enteredPin);
      setPin("");
    } else if (mode === "confirm") {
      if (enteredPin === setupPin) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onSuccess?.();
        onSetup?.(enteredPin);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setError("PINs do not match. Try again.");
        shake();
        setPin("");
      }
    }
  }

  function pressKey(key: string) {
    if (key === "⌫") {
      setPin((p) => p.slice(0, -1));
      setError("");
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (key === "") {
      // empty key
    } else if (pin.length < PIN_LENGTH) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setPin((p) => p + key);
      setError("");
    }
  }

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.primary, paddingTop: topPadding + 40 },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.iconWrap}>
          <Ionicons name="shield-checkmark" size={40} color="rgba(255,255,255,0.9)" />
        </View>
        <Text style={styles.title}>{title ?? "Enter PIN"}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>

      <Animated.View
        style={[styles.dotsRow, { transform: [{ translateX: shakeAnim }] }]}
      >
        {Array.from({ length: PIN_LENGTH }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor:
                  i < pin.length ? "#ffffff" : "rgba(255,255,255,0.3)",
              },
            ]}
          />
        ))}
      </Animated.View>

      {error ? <Text style={styles.error}>{error}</Text> : <View style={styles.errorPlaceholder} />}

      <View style={styles.keypad}>
        {KEYPAD.map((row, ri) => (
          <View key={ri} style={styles.row}>
            {row.map((key, ki) => (
              <TouchableOpacity
                key={ki}
                style={[
                  styles.key,
                  key === "" && styles.keyEmpty,
                  key === "⌫" && styles.keyBackspace,
                ]}
                onPress={() => pressKey(key)}
                disabled={key === ""}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.keyText,
                    key === "⌫" && styles.keyBackspaceText,
                  ]}
                >
                  {key}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 40,
  },
  iconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    color: "#ffffff",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    color: "rgba(255,255,255,0.7)",
    textAlign: "center",
    paddingHorizontal: 30,
  },
  dotsRow: {
    flexDirection: "row",
    gap: 20,
    marginBottom: 12,
  },
  dot: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  error: {
    color: "#FFCDD2",
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    marginBottom: 24,
    textAlign: "center",
  },
  errorPlaceholder: {
    height: 38,
    marginBottom: 24,
  },
  keypad: {
    gap: 16,
    paddingHorizontal: 40,
    width: "100%",
    maxWidth: 320,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  key: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  keyEmpty: {
    backgroundColor: "transparent",
  },
  keyBackspace: {
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  keyText: {
    fontSize: 24,
    fontFamily: "Inter_500Medium",
    color: "#ffffff",
  },
  keyBackspaceText: {
    fontSize: 22,
  },
});
