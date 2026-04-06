import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface MedicineRecord {
  id: string;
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
  billId: string;
  createdAt: string;
}

export interface PriceAlert {
  id: string;
  medicineName: string;
  oldRate: number;
  newRate: number;
  distributor: string;
  detectedAt: string;
  seen: boolean;
}

export interface MedicineProfile {
  medicineName: string;
  records: MedicineRecord[];
  latestRate: number;
  previousRate: number | null;
  distributors: string[];
  hasPriceChange: boolean;
  latestDiscountPercent: number;
}

interface DatabaseContextValue {
  records: MedicineRecord[];
  priceAlerts: PriceAlert[];
  isLoaded: boolean;
  addRecords: (recs: Omit<MedicineRecord, "id" | "createdAt">[]) => Promise<void>;
  getMedicineProfile: (name: string) => MedicineProfile | null;
  searchMedicines: (query: string) => string[];
  getAllMedicineNames: () => string[];
  markAlertSeen: (id: string) => Promise<void>;
  clearAllData: () => Promise<void>;
  unseenAlertCount: number;
}

const DatabaseContext = createContext<DatabaseContextValue | null>(null);

const RECORDS_KEY = "pharma_records_v2";
const ALERTS_KEY = "pharma_alerts_v1";

export function DatabaseProvider({ children }: { children: React.ReactNode }) {
  const [records, setRecords] = useState<MedicineRecord[]>([]);
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [rStr, aStr] = await Promise.all([
        AsyncStorage.getItem(RECORDS_KEY),
        AsyncStorage.getItem(ALERTS_KEY),
      ]);
      setRecords(rStr ? JSON.parse(rStr) : []);
      setPriceAlerts(aStr ? JSON.parse(aStr) : []);
    } catch (e) {
      console.warn("Failed to load data", e);
    } finally {
      setIsLoaded(true);
    }
  }

  async function saveRecords(updated: MedicineRecord[]) {
    setRecords(updated);
    await AsyncStorage.setItem(RECORDS_KEY, JSON.stringify(updated));
  }

  async function saveAlerts(updated: PriceAlert[]) {
    setPriceAlerts(updated);
    await AsyncStorage.setItem(ALERTS_KEY, JSON.stringify(updated));
  }

  const addRecords = useCallback(
    async (newRecs: Omit<MedicineRecord, "id" | "createdAt">[]) => {
      const now = new Date().toISOString();
      const withIds: MedicineRecord[] = newRecs.map((r) => ({
        ...r,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        createdAt: now,
      }));

      const updated = [...records, ...withIds];
      await saveRecords(updated);

      // Detect price changes
      const newAlerts: PriceAlert[] = [];
      for (const rec of withIds) {
        const existingForMed = records
          .filter(
            (r) => r.medicineName.toLowerCase() === rec.medicineName.toLowerCase()
          )
          .sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        if (existingForMed.length > 0) {
          const prevRate = existingForMed[0]!.rate;
          if (Math.abs(prevRate - rec.rate) > 0.001) {
            newAlerts.push({
              id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
              medicineName: rec.medicineName,
              oldRate: prevRate,
              newRate: rec.rate,
              distributor: rec.distributorName,
              detectedAt: now,
              seen: false,
            });
          }
        }
      }

      if (newAlerts.length > 0) {
        await saveAlerts([...priceAlerts, ...newAlerts]);
      }
    },
    [records, priceAlerts]
  );

  const getMedicineProfile = useCallback(
    (name: string): MedicineProfile | null => {
      const medRecords = records
        .filter((r) => r.medicineName.toLowerCase() === name.toLowerCase())
        .sort(
          (a, b) =>
            new Date(b.dateOfPurchase).getTime() -
            new Date(a.dateOfPurchase).getTime()
        );
      if (medRecords.length === 0) return null;

      const latestRate = medRecords[0]!.rate;
      const previousRate = medRecords.length > 1 ? medRecords[1]!.rate : null;
      const distributors = [...new Set(medRecords.map((r) => r.distributorName))];
      const hasPriceChange =
        previousRate !== null && Math.abs(latestRate - previousRate) > 0.001;
      const latestDiscountPercent = medRecords[0]!.discountPercent ?? 0;

      return {
        medicineName: name,
        records: medRecords,
        latestRate,
        previousRate,
        distributors,
        hasPriceChange,
        latestDiscountPercent,
      };
    },
    [records]
  );

  const searchMedicines = useCallback(
    (query: string): string[] => {
      if (!query.trim()) return [];
      const q = query.toLowerCase();
      const names = new Set<string>();
      for (const r of records) {
        if (r.medicineName.toLowerCase().includes(q)) {
          names.add(r.medicineName);
        }
      }
      return Array.from(names).sort();
    },
    [records]
  );

  const getAllMedicineNames = useCallback((): string[] => {
    const names = new Set<string>();
    for (const r of records) {
      names.add(r.medicineName);
    }
    return Array.from(names).sort();
  }, [records]);

  const markAlertSeen = useCallback(
    async (id: string) => {
      const updated = priceAlerts.map((a) =>
        a.id === id ? { ...a, seen: true } : a
      );
      await saveAlerts(updated);
    },
    [priceAlerts]
  );

  const clearAllData = useCallback(async () => {
    await Promise.all([
      AsyncStorage.removeItem(RECORDS_KEY),
      AsyncStorage.removeItem(ALERTS_KEY),
    ]);
    setRecords([]);
    setPriceAlerts([]);
  }, []);

  const unseenAlertCount = priceAlerts.filter((a) => !a.seen).length;

  return (
    <DatabaseContext.Provider
      value={{
        records,
        priceAlerts,
        isLoaded,
        addRecords,
        getMedicineProfile,
        searchMedicines,
        getAllMedicineNames,
        markAlertSeen,
        clearAllData,
        unseenAlertCount,
      }}
    >
      {children}
    </DatabaseContext.Provider>
  );
}

export function useDatabase() {
  const ctx = useContext(DatabaseContext);
  if (!ctx) throw new Error("useDatabase must be used inside DatabaseProvider");
  return ctx;
}
