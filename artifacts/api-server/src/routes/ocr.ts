import { Router } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

const PHARMA_OCR_PROMPT = `You are a pharmaceutical OCR expert with perfect accuracy. Analyze this pharmacy/distributor bill image.

Extract ALL medicine line items from the bill. For each medicine, extract:
1. medicineName: Full accurate medicine name. Fix obvious OCR character errors ONLY (e.g., "LEV0" → "LEVO", zero vs letter O in medicine names, 1 vs I). NEVER guess or hallucinate medicine names.
2. quantity: Number of units purchased (integer)  
3. rate: Price per unit in rupees (decimal, e.g., 15.50)
4. batchNumber: Batch/lot number as printed exactly
5. expiryDate: Expiry date as printed (e.g., "06/26", "06/2026", "Jun-26")
6. distributorName: The distributor/supplier company name from the bill header
7. dateOfPurchase: Bill date in YYYY-MM-DD format. If not found use today: ${new Date().toISOString().split("T")[0]}

CRITICAL ACCURACY RULES:
- Medicine names are life-critical — be 100% accurate
- Only fix obvious character substitutions (0/O, 1/I, 5/S) in medicine names, never guess
- Extract batch numbers exactly as printed — do not modify
- If a value cannot be clearly read, use "UNKNOWN" for text fields or 0 for numbers
- Extract EVERY line item on the bill, not just some of them
- Return ONLY valid JSON, no markdown, no explanation

Required JSON format:
{
  "distributorName": "company name",
  "dateOfPurchase": "YYYY-MM-DD",
  "medicines": [
    {
      "medicineName": "EXACT NAME",
      "quantity": 10,
      "rate": 15.50,
      "batchNumber": "BN12345",
      "expiryDate": "06/26"
    }
  ],
  "confidence": 0.95
}`;

router.post("/extract", async (req, res) => {
  const { image, mimeType = "image/jpeg" } = req.body as {
    image: string;
    mimeType?: string;
  };

  if (!image) {
    return res.status(400).json({ error: "image is required" });
  }

  // Validate base64
  if (!image || image.length < 100) {
    return res.status(400).json({ error: "Invalid image data" });
  }

  const validMimeTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  const safeMime = validMimeTypes.includes(mimeType) ? mimeType : "image/jpeg";

  try {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: safeMime as "image/jpeg" | "image/png" | "image/gif" | "image/webp",
                data: image,
              },
            },
            {
              type: "text",
              text: PHARMA_OCR_PROMPT,
            },
          ],
        },
      ],
    });

    const block = response.content[0];
    if (!block || block.type !== "text") {
      return res.status(500).json({ error: "No text response from AI" });
    }

    let parsed: {
      distributorName: string;
      dateOfPurchase: string;
      medicines: Array<{
        medicineName: string;
        quantity: number;
        rate: number;
        batchNumber: string;
        expiryDate: string;
      }>;
      confidence: number;
    };

    try {
      // Strip any potential markdown code fences
      const cleanText = block.text
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      parsed = JSON.parse(cleanText);
    } catch {
      return res.status(500).json({ error: "Failed to parse AI response" });
    }

    // Enrich each medicine with distributor and date from bill header
    const enriched = (parsed.medicines ?? []).map((m) => ({
      ...m,
      distributorName: parsed.distributorName || "UNKNOWN",
      dateOfPurchase: parsed.dateOfPurchase || new Date().toISOString().split("T")[0],
    }));

    return res.json({
      result: {
        medicines: enriched,
        rawText: block.text,
        confidence: parsed.confidence ?? 0.9,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "OCR processing failed";
    req.log.error({ err }, "OCR extraction failed");
    return res.status(500).json({ error: message });
  }
});

export default router;
