import React, { createContext, useCallback, useContext, useState } from "react";

export interface ExtractedMedicine {
  medicineName: string;
  quantity: number;
  bonusQuantity: number;
  rate: number;
  discountPercent: number;
  batchNumber: string;
  expiryDate: string;
  distributorName: string;
  dateOfPurchase: string;
  advanceTax: number;
  salesTax: number;
  furtherTax: number;
  totalAmount: number;
}

export interface BillSummary {
  distributorName: string;
  dateOfPurchase: string;
  advanceTax: number;
  salesTax: number;
  furtherTax: number;
  totalAmount: number;
}

export interface OcrResult {
  medicines: ExtractedMedicine[];
  rawText: string;
  confidence: number;
  billSummary?: BillSummary;
}

interface OcrContextValue {
  isProcessing: boolean;
  lastResult: OcrResult | null;
  error: string | null;
  processImage: (base64Image: string, mimeType: string) => Promise<OcrResult | null>;
  clearResult: () => void;
}

const OcrContext = createContext<OcrContextValue | null>(null);

export function OcrProvider({ children }: { children: React.ReactNode }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastResult, setLastResult] = useState<OcrResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const processImage = useCallback(
    async (base64Image: string, mimeType: string): Promise<OcrResult | null> => {
      setIsProcessing(true);
      setError(null);

      try {
        const response = await fetch(
          `https://${process.env.EXPO_PUBLIC_DOMAIN}/api/ocr/extract`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ image: base64Image, mimeType }),
          }
        );

        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }

        const data: { result: OcrResult } = await response.json();
        const result = data.result;
        setLastResult(result);
        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to process image";
        setError(msg);
        return null;
      } finally {
        setIsProcessing(false);
      }
    },
    []
  );

  const clearResult = useCallback(() => {
    setLastResult(null);
    setError(null);
  }, []);

  return (
    <OcrContext.Provider value={{ isProcessing, lastResult, error, processImage, clearResult }}>
      {children}
    </OcrContext.Provider>
  );
}

export function useOcr() {
  const ctx = useContext(OcrContext);
  if (!ctx) throw new Error("useOcr must be used inside OcrProvider");
  return ctx;
}
