import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { MealEntry, MonthlyBillRecord, TiffinConfig } from '../types';
import {
  clampCount,
  clampPrice,
  normalizeMealEntry,
  sanitizeNote,
  sanitizeServiceName,
} from '../utils/billing';

export function subscribeUserConfig(
  uid: string,
  onData: (config: TiffinConfig | null) => void,
): () => void {
  const path = `users/${uid}/config/default`;
  const ref = doc(db, 'users', uid, 'config', 'default');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        serviceName: sanitizeServiceName(String(d.serviceName ?? '')),
        vegMealPrice: clampPrice(Number(d.vegMealPrice ?? 90)),
        nonVegMealPrice: clampPrice(Number(d.nonVegMealPrice ?? 135)),
        defaultVegCount: clampCount(Number(d.defaultVegCount ?? 3)),
        defaultNonVegSundayCount: clampCount(Number(d.defaultNonVegSundayCount ?? 2)),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    },
  );
}

export function subscribeMonthEntries(
  uid: string,
  monthKey: string,
  onData: (entries: Record<string, MealEntry>) => void,
): () => void {
  const path = `users/${uid}/mealEntries`;
  const q = query(
    collection(db, 'users', uid, 'mealEntries'),
    where('ownerId', '==', uid),
    where('monthKey', '==', monthKey),
    limit(60),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const map: Record<string, MealEntry> = {};
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const dateKey = String(d.dateKey ?? docSnap.id);
        map[dateKey] = normalizeMealEntry({
          dateKey,
          status: d.status,
          vegCount: Number(d.vegCount ?? 0),
          nonVegCount: Number(d.nonVegCount ?? 0),
          note: String(d.note ?? ''),
        });
      });
      onData(map);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export function subscribeMonthlyBill(
  uid: string,
  monthKey: string,
  onData: (bill: MonthlyBillRecord | null) => void,
): () => void {
  const path = `users/${uid}/monthlyBills/${monthKey}`;
  const ref = doc(db, 'users', uid, 'monthlyBills', monthKey);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        monthKey,
        status: d.status === 'settled' ? 'settled' : 'open',
        settledAmount: Number(d.settledAmount ?? 0),
        paymentNote: sanitizeNote(String(d.paymentNote ?? '')),
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    },
  );
}

export async function saveUserConfig(uid: string, config: TiffinConfig): Promise<void> {
  const path = `users/${uid}/config/default`;
  try {
    await setDoc(doc(db, 'users', uid, 'config', 'default'), {
      ownerId: uid,
      serviceName: sanitizeServiceName(config.serviceName),
      vegMealPrice: clampPrice(config.vegMealPrice),
      nonVegMealPrice: clampPrice(config.nonVegMealPrice),
      defaultVegCount: clampCount(config.defaultVegCount),
      defaultNonVegSundayCount: clampCount(config.defaultNonVegSundayCount),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveMealEntryToCloud(uid: string, entry: MealEntry): Promise<void> {
  const normalized = normalizeMealEntry(entry);
  const path = `users/${uid}/mealEntries/${normalized.dateKey}`;
  try {
    await setDoc(doc(db, 'users', uid, 'mealEntries', normalized.dateKey), {
      ownerId: uid,
      dateKey: normalized.dateKey,
      monthKey: normalized.monthKey,
      status: normalized.status,
      vegCount: normalized.vegCount,
      nonVegCount: normalized.nonVegCount,
      note: normalized.note,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMealEntryFromCloud(uid: string, dateKey: string): Promise<void> {
  const path = `users/${uid}/mealEntries/${dateKey}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'mealEntries', dateKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveMonthlyBillToCloud(
  uid: string,
  bill: MonthlyBillRecord,
): Promise<void> {
  const path = `users/${uid}/monthlyBills/${bill.monthKey}`;
  const ref = doc(db, 'users', uid, 'monthlyBills', bill.monthKey);
  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        monthKey: bill.monthKey,
        status: bill.status,
        settledAmount: Math.max(0, Math.min(1000000, Math.round(bill.settledAmount * 100) / 100)),
        paymentNote: sanitizeNote(bill.paymentNote),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const prevStatus = existingSnap.data().status;
    if (prevStatus === 'settled' && bill.status === 'open') {
      await setDoc(
        ref,
        {
          ownerId: uid,
          monthKey: bill.monthKey,
          status: 'open',
          settledAmount: existingSnap.data().settledAmount,
          paymentNote: existingSnap.data().paymentNote,
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
      return;
    }

    await setDoc(ref, {
      ownerId: uid,
      monthKey: bill.monthKey,
      status: bill.status,
      settledAmount: Math.max(0, Math.min(1000000, Math.round(bill.settledAmount * 100) / 100)),
      paymentNote: sanitizeNote(bill.paymentNote),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Optionally uploads local entries to an empty cloud workspace on first sign-in (capped at 10 docs).
 */
export async function syncLocalEntriesToCloudIfEmpty(
  uid: string,
  config: TiffinConfig,
  localEntries: Record<string, MealEntry>,
): Promise<void> {
  const path = `users/${uid}/mealEntries`;
  try {
    const existingQuery = query(
      collection(db, 'users', uid, 'mealEntries'),
      where('ownerId', '==', uid),
      limit(1),
    );
    const snap = await getDocs(existingQuery);
    if (!snap.empty) {
      return;
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'users', uid, 'config', 'default'), {
      ownerId: uid,
      serviceName: sanitizeServiceName(config.serviceName),
      vegMealPrice: clampPrice(config.vegMealPrice),
      nonVegMealPrice: clampPrice(config.nonVegMealPrice),
      defaultVegCount: clampCount(config.defaultVegCount),
      defaultNonVegSundayCount: clampCount(config.defaultNonVegSundayCount),
      updatedAt: serverTimestamp(),
    });

    const entriesList = Object.values(localEntries).slice(0, 10);
    for (const raw of entriesList) {
      const normalized = normalizeMealEntry(raw);
      batch.set(doc(db, 'users', uid, 'mealEntries', normalized.dateKey), {
        ownerId: uid,
        dateKey: normalized.dateKey,
        monthKey: normalized.monthKey,
        status: normalized.status,
        vegCount: normalized.vegCount,
        nonVegCount: normalized.nonVegCount,
        note: normalized.note,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
