import React, { createContext, useCallback, useContext, useState } from "react";

export interface ExtractedMedicine {
  medicineName: string;
  quantity: number;
  rate: number;
  batchNumber: string;
  expiryDate: string;
  distributorName: string;
  dateOfPurchase: string;
}

export interface OcrResult {
  medicines: ExtractedMedicine[];
  rawText: string;
  confidence: number;
}

interface OcrContextValue {
  isProcessing: boolean;
  lastResult: OcrResult | null;
  error: string | null;
  processImage: (base64Image: string, mimeType: string) => Promise<OcrResult | null>;
  clearResult: () => void;
}

const OcrContext = createContext<OcrContextValue | null>(null);

const PHARMA_OCR_PROMPT = `You are a pharmaceutical OCR expert. Analyze this pharmacy/distributor bill image with extreme precision.

Extract ALL medicine line items from the bill. For each medicine, extract:
1. medicineName: Full accurate medicine name (fix obvious OCR errors like "LEV0" -> "LEVO", "0" vs "O" confusion)
2. quantity: Number of units (integer)
3. rate: Price per unit in rupees (decimal number)
4. batchNumber: Batch/lot number (exact as shown)
5. expiryDate: Expiry date in MM/YY or MM/YYYY format
6. distributorName: The distributor/supplier name from the bill header
7. dateOfPurchase: Bill date in YYYY-MM-DD format, or today's date if not found

CRITICAL RULES:
- Medicine names must be 100% accurate - these are life-critical medications
- Fix obvious character substitution errors (0/O, 1/I, 5/S) only for medicine names
- Never guess or hallucinate medicine names
- Extract exact batch numbers as printed
- If a field cannot be read, use "UNKNOWN" for text or 0 for numbers
- Return ONLY valid JSON, no other text

Respond with this exact JSON structure:
{
  "distributorName": "name from bill header",
  "dateOfPurchase": "YYYY-MM-DD",
  "medicines": [
    {
      "medicineName": "exact corrected name",
      "quantity": 10,
      "rate": 15.50,
      "batchNumber": "BN12345",
      "expiryDate": "06/2026"
    }
  ],
  "confidence": 0.95
}`;

export function OcrProvider({ children }: { children: React.ReactNode }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastResult, setLastResult] = useState<OcrResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const processImage = useCallback(
    async (base64Image: string, mimeType: string): Promise<OcrResult | null> => {
      setIsProcessing(true);
      setError(null);

      try {
        const response = await fetch(`https://${process.env.EXPO_PUBLIC_DOMAIN}/api/ocr/extract`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ image: base64Image, mimeType }),
        });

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

export { PHARMA_OCR_PROMPT };
