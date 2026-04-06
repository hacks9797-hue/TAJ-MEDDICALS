import { router } from "expo-router";
import React, { useState } from "react";
import PinScreen from "@/components/PinScreen";
import { usePin } from "@/context/PinContext";

export default function PinSetupScreen() {
  const { setPin } = usePin();
  const [step, setStep] = useState<"enter" | "confirm">("enter");
  const [enteredPin, setEnteredPin] = useState("");

  if (step === "enter") {
    return (
      <PinScreen
        mode="setup"
        title="Create PIN"
        subtitle="Set a 4-digit PIN to protect your pharmacy data"
        onSetup={(pin) => {
          setEnteredPin(pin);
          setStep("confirm");
        }}
      />
    );
  }

  return (
    <PinScreen
      mode="confirm"
      title="Confirm PIN"
      subtitle="Re-enter your PIN to confirm"
      setupPin={enteredPin}
      onSuccess={async () => {
        await setPin(enteredPin);
        router.replace("/");
      }}
      onSetup={() => {}}
    />
  );
}
