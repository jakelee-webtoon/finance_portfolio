export const FIRESTORE_COLLECTIONS = {
  assets: {
    collectionName: 'assets',
    storageKey: 'finance-assets',
    label: 'Assets',
    dateFields: ['as_of_date'],
  },
  stockHoldings: {
    collectionName: 'stockHoldings',
    storageKey: 'finance-stock-holdings',
    label: 'Stock Holdings',
    dateFields: ['as_of_date'],
  },
  salaries: {
    collectionName: 'salaries',
    storageKey: 'finance-salaries',
    label: 'Salaries',
    dateFields: [],
  },
  apartments: {
    collectionName: 'apartments',
    storageKey: 'finance-apartments',
    label: 'Apartments',
    dateFields: ['as_of_date'],
  },
  // Keep the legacy collection mapping for restoring existing backups and pending writes.
  income: {
    collectionName: 'income',
    storageKey: 'finance-income',
    label: 'Income',
    dateFields: ['as_of_date'],
  },
  liabilities: {
    collectionName: 'liabilities',
    storageKey: 'finance-liabilities',
    label: 'Liabilities',
    dateFields: ['as_of_date'],
  },
  ledgerEntries: {
    collectionName: 'ledgerEntries',
    storageKey: 'finance-ledger-entries',
    label: 'Ledger Entries',
    dateFields: ['date', 'as_of_date'],
  },
  monthlyPlanEntries: {
    collectionName: 'monthlyPlanEntries',
    storageKey: 'finance-monthly-plan-entries',
    label: 'Monthly Plan Entries',
    dateFields: ['as_of_date'],
  },
  assistantSummaries: {
    collectionName: 'assistantSummaries',
    storageKey: 'finance-assistant-summaries',
    label: 'Assistant Summaries',
    dateFields: [],
  },
} as const;

export type FirestoreCollectionKey = keyof typeof FIRESTORE_COLLECTIONS;

export type CollectionWriteOperation<T extends { id: string }> =
  | { type: 'delete'; id: string }
  | { type: 'set'; id: string; item: T };

export function mergeCollectionItems<T extends { id: string }>(existing: T[], updates: T[]): T[] {
  const merged = new Map(existing.map(item => [item.id, item]));
  updates.forEach(item => merged.set(item.id, item));
  return Array.from(merged.values());
}

export function removeUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .map((item) => removeUndefinedDeep(item))
      .filter((item) => item !== undefined) as T;
  }
  if (!value || typeof value !== 'object') return value;
  if (value instanceof Date) return value;
  // Production minification renames SDK classes; keep Timestamp values native.
  const timestamp = value as { toDate?: unknown; toMillis?: unknown };
  if (typeof timestamp.toDate === 'function' && typeof timestamp.toMillis === 'function') return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .map(([key, item]) => [key, removeUndefinedDeep(item)])
  ) as T;
}

export function planCollectionWrites<T extends { id: string }>(
  existingIds: Iterable<string>,
  items: T[],
  maxBatchSize = 450
): { batches: CollectionWriteOperation<T>[][]; deletedCount: number; savedCount: number } {
  if (!Number.isInteger(maxBatchSize) || maxBatchSize < 1 || maxBatchSize > 500) {
    throw new Error('maxBatchSize must be an integer between 1 and 500.');
  }

  const uniqueItems = new Map<string, T>();
  items.forEach((item) => uniqueItems.set(item.id, item));

  const operations: CollectionWriteOperation<T>[] = [];
  let deletedCount = 0;

  for (const id of existingIds) {
    if (!uniqueItems.has(id)) {
      operations.push({ type: 'delete', id });
      deletedCount += 1;
    }
  }

  uniqueItems.forEach((item, id) => {
    operations.push({ type: 'set', id, item });
  });

  const batches: CollectionWriteOperation<T>[][] = [];
  for (let index = 0; index < operations.length; index += maxBatchSize) {
    batches.push(operations.slice(index, index + maxBatchSize));
  }

  return { batches, deletedCount, savedCount: uniqueItems.size };
}

export function planCollectionUpserts<T extends { id: string }>(
  items: T[],
  maxBatchSize = 450
): { batches: CollectionWriteOperation<T>[][]; savedCount: number } {
  if (!Number.isInteger(maxBatchSize) || maxBatchSize < 1 || maxBatchSize > 500) {
    throw new Error('maxBatchSize must be an integer between 1 and 500.');
  }

  const uniqueItems = new Map<string, T>();
  items.forEach((item) => uniqueItems.set(item.id, item));

  const operations: CollectionWriteOperation<T>[] = Array.from(
    uniqueItems,
    ([id, item]) => ({ type: 'set', id, item })
  );
  const batches: CollectionWriteOperation<T>[][] = [];
  for (let index = 0; index < operations.length; index += maxBatchSize) {
    batches.push(operations.slice(index, index + maxBatchSize));
  }

  return { batches, savedCount: uniqueItems.size };
}

// Explicit item intent; omitted IDs are never interpreted as deletions.
export type ItemChange<T extends { id: string } = { id: string }> = {
  id: string;
  before: T | null;
  after: T | null;
  verifyOnly?: boolean;
};

export function stableData(value: unknown): string {
  const normalize = (item: any): any => {
    if (item?.toMillis instanceof Function) return item.toMillis();
    if (Array.isArray(item)) return item.map(normalize);
    if (item && typeof item === 'object') return Object.fromEntries(
      Object.keys(item).sort().filter(key => item[key] !== undefined).map(key => [key, normalize(item[key])])
    );
    return item;
  };
  return JSON.stringify(normalize(value));
}

export function applyItemChanges<T extends { id: string }>(items: T[], changes: ItemChange<T>[]): T[] {
  const merged = new Map(items.map(item => [item.id, item]));
  changes.forEach(change => {
    if (change.after) merged.set(change.id, change.after);
    else merged.delete(change.id);
  });
  return [...merged.values()];
}

export function assertItemWrite(current: unknown, before: unknown, after: unknown): void {
  // A lost acknowledgement can safely be retried.
  if (stableData(current) === stableData(after)) return;
  if (stableData(current) !== stableData(before)) {
    throw new Error('다른 기기에서 같은 항목이 변경되었습니다. 미저장 변경을 확인한 뒤 서버 자료를 다시 불러와 주세요.');
  }
}
