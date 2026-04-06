import { Router } from "express";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

const PHARMA_OCR_PROMPT = `You are a pharmaceutical OCR expert for Pakistani pharmacy bills. Analyze this distributor/pharmacy bill image with extreme precision.

Extract ALL medicine line items. For each medicine extract:

1. medicineName — Full accurate name. Only fix obvious OCR character errors (LEV0→LEVO, 0/O, 1/I). NEVER guess.
2. quantity — Total units purchased (integer), e.g., if bill says "10+2" that means 10 bought, 2 free → quantity=10
3. bonusQuantity — Free units given as bonus. e.g., "10+2 Free" → bonusQuantity=2, "1+1 Free" → bonusQuantity=1. If no bonus, use 0.
4. rate — Price per unit in Pakistani Rupees (PKR), decimal. e.g., 150.00
5. discountPercent — Discount percentage. 
   - If bill shows a % discount directly, use that.
   - If bill shows bonus units (e.g., 1+1 free), calculate: bonusQty/(totalQty+bonusQty)*100. e.g., 1+1 free = 1/2*100 = 50%, 2+1 free = 1/3*100 = 33.33%, 1+2 free = 2/3*100 = 66.67%
   - If no discount, use 0.
6. batchNumber — Exact batch/lot number as printed.
7. expiryDate — Expiry date as printed (e.g., "06/26", "Dec-26", "06/2026").
8. distributorName — Distributor/supplier company name from bill header.
9. dateOfPurchase — Bill date YYYY-MM-DD. If not found use today: ${new Date().toISOString().split("T")[0]}
10. advanceTax — Advance tax amount in PKR on this line item (if shown). Use 0 if not shown.
11. salesTax — Sales tax / GST amount in PKR on this line item (if shown). Use 0 if not shown.
12. furtherTax — Further tax amount in PKR on this line item (if shown). Use 0 if not shown.
13. totalAmount — Total amount for this line (after taxes, before any discount) in PKR. Use 0 if not calculable.

Also extract bill-level totals:
- billAdvanceTax: total advance tax on the entire bill (PKR)
- billSalesTax: total sales tax/GST on the entire bill (PKR)
- billFurtherTax: total further tax on the entire bill (PKR)
- billTotalAmount: grand total of the bill (PKR)

CRITICAL RULES:
- Medicine names are life-critical — 100% accuracy required
- Never modify batch numbers
- Extract EVERY line item, not just some
- All monetary values in Pakistani Rupees (PKR)
- Return ONLY valid JSON, no markdown, no explanation

Required JSON format:
{
  "distributorName": "ABC Pharma Distributors",
  "dateOfPurchase": "2024-01-15",
  "billAdvanceTax": 250.00,
  "billSalesTax": 500.00,
  "billFurtherTax": 0,
  "billTotalAmount": 15000.00,
  "medicines": [
    {
      "medicineName": "AUGMENTIN 625MG TAB",
      "quantity": 10,
      "bonusQuantity": 2,
      "rate": 250.00,
      "discountPercent": 16.67,
      "batchNumber": "AUG2024A",
      "expiryDate": "12/26",
      "advanceTax": 25.00,
      "salesTax": 50.00,
      "furtherTax": 0,
      "totalAmount": 2575.00
    }
  ],
  "confidence": 0.95
}`;

router.post("/extract", async (req, res) => {
  const { image, mimeType = "image/jpeg" } = req.body as {
    image: string;
    mimeType?: string;
  };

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
      billAdvanceTax?: number;
      billSalesTax?: number;
      billFurtherTax?: number;
      billTotalAmount?: number;
      medicines: Array<{
        medicineName: string;
        quantity: number;
        bonusQuantity?: number;
        rate: number;
        discountPercent?: number;
        batchNumber: string;
        expiryDate: string;
        advanceTax?: number;
        salesTax?: number;
        furtherTax?: number;
        totalAmount?: number;
      }>;
      confidence: number;
    };

    try {
      const cleanText = block.text
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      parsed = JSON.parse(cleanText);
    } catch {
      return res.status(500).json({ error: "Failed to parse AI response" });
    }

    const enriched = (parsed.medicines ?? []).map((m) => {
      const bonus = m.bonusQuantity ?? 0;
      const qty = m.quantity ?? 0;
      // Recalculate discount if bonus given but discountPercent is missing or zero
      let discountPercent = m.discountPercent ?? 0;
      if (bonus > 0 && discountPercent === 0) {
        discountPercent = parseFloat(((bonus / (qty + bonus)) * 100).toFixed(2));
      }

      return {
        medicineName: m.medicineName,
        quantity: qty,
        bonusQuantity: bonus,
        rate: m.rate ?? 0,
        discountPercent,
        batchNumber: m.batchNumber,
        expiryDate: m.expiryDate,
        advanceTax: m.advanceTax ?? 0,
        salesTax: m.salesTax ?? 0,
        furtherTax: m.furtherTax ?? 0,
        totalAmount: m.totalAmount ?? 0,
        distributorName: parsed.distributorName || "UNKNOWN",
        dateOfPurchase: parsed.dateOfPurchase || new Date().toISOString().split("T")[0],
      };
    });

    return res.json({
      result: {
        medicines: enriched,
        rawText: block.text,
        confidence: parsed.confidence ?? 0.9,
        billSummary: {
          distributorName: parsed.distributorName || "UNKNOWN",
          dateOfPurchase: parsed.dateOfPurchase || new Date().toISOString().split("T")[0],
          advanceTax: parsed.billAdvanceTax ?? 0,
          salesTax: parsed.billSalesTax ?? 0,
          furtherTax: parsed.billFurtherTax ?? 0,
          totalAmount: parsed.billTotalAmount ?? 0,
        },
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "OCR processing failed";
    req.log.error({ err }, "OCR extraction failed");
    return res.status(500).json({ error: message });
  }
});

export default router;
