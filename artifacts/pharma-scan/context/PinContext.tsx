import * as SecureStore from "expo-secure-store";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface PinContextValue {
  hasPin: boolean;
  isUnlocked: boolean;
  isChecking: boolean;
  setPin: (pin: string) => Promise<void>;
  verifyPin: (pin: string) => Promise<boolean>;
  removePin: () => Promise<void>;
  lock: () => void;
}

const PinContext = createContext<PinContextValue | null>(null);

const PIN_KEY = "pharma_pin_v1";

async function storePin(pin: string) {
  if (Platform.OS === "web") {
    await AsyncStorage.setItem(PIN_KEY, pin);
  } else {
    await SecureStore.setItemAsync(PIN_KEY, pin);
  }
}

async function getPin(): Promise<string | null> {
  if (Platform.OS === "web") {
    return AsyncStorage.getItem(PIN_KEY);
  }
  return SecureStore.getItemAsync(PIN_KEY);
}

async function deletePin() {
  if (Platform.OS === "web") {
    await AsyncStorage.removeItem(PIN_KEY);
  } else {
    await SecureStore.deleteItemAsync(PIN_KEY);
  }
}

export function PinProvider({ children }: { children: React.ReactNode }) {
  const [hasPin, setHasPin] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    (async () => {
      const pin = await getPin();
      if (pin) {
        setHasPin(true);
        setIsUnlocked(false);
      } else {
        setHasPin(false);
        setIsUnlocked(true);
      }
      setIsChecking(false);
    })();
  }, []);

  const setPin = useCallback(async (pin: string) => {
    await storePin(pin);
    setHasPin(true);
    setIsUnlocked(true);
  }, []);

  const verifyPin = useCallback(async (pin: string): Promise<boolean> => {
    const stored = await getPin();
    if (stored === pin) {
      setIsUnlocked(true);
      return true;
    }
    return false;
  }, []);

  const removePin = useCallback(async () => {
    await deletePin();
    setHasPin(false);
    setIsUnlocked(true);
  }, []);

  const lock = useCallback(() => {
    setIsUnlocked(false);
  }, []);

  return (
    <PinContext.Provider
      value={{ hasPin, isUnlocked, isChecking, setPin, verifyPin, removePin, lock }}
    >
      {children}
    </PinContext.Provider>
  );
}

export function usePin() {
  const ctx = useContext(PinContext);
  if (!ctx) throw new Error("usePin must be used inside PinProvider");
  return ctx;
}
