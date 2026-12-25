import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { toast } from 'sonner';
import { recoveryAdvice } from '@/src/lib/appErrors';

export interface StorageCodec<T> {
  parse: (raw: string) => T | undefined;
  serialize: (value: T) => string;
}

export const stringCodec: StorageCodec<string> = { parse: (raw) => raw, serialize: (v) => v };

export const numberCodec: StorageCodec<number> = {
  parse: (raw) => {
    const n = parseFloat(raw);
    return Number.isFinite(n) ? n : undefined;
  },
  serialize: String,
};

export const booleanCodec: StorageCodec<boolean> = { parse: (raw) => raw === 'true', serialize: String };

export function jsonCodec<T>(validate?: (value: unknown) => T | undefined): StorageCodec<T> {
  return {
    parse: (raw) => {
      try {
        const value = JSON.parse(raw);
        return validate ? validate(value) : (value as T);
      } catch {
        return undefined;
      }
    },
    serialize: (v) => JSON.stringify(v),
  };
}

function codecFor<T>(initial: T): StorageCodec<T> {
  if (typeof initial === 'number') return numberCodec as unknown as StorageCodec<T>;
  if (typeof initial === 'boolean') return booleanCodec as unknown as StorageCodec<T>;
  if (typeof initial === 'string') return stringCodec as unknown as StorageCodec<T>;
  return jsonCodec<T>();
}

function read<T>(key: string, codec: StorageCodec<T>): T | undefined {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? undefined : codec.parse(raw);
  } catch (_) {
    return undefined;
  }
}

/**
 * useState that is loaded from and saved to localStorage under `key`.
 * The codec is picked from the initial value's type unless one is given.
 */
export function usePersistentState<T>(
  key: string,
  initial: T | (() => T),
  codec?: StorageCodec<T>
): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    const fallback = typeof initial === 'function' ? (initial as () => T)() : initial;
    return read(key, codec ?? codecFor(fallback)) ?? fallback;
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, (codec ?? codecFor(value)).serialize(value));
    } catch {
      // A single warning even if several fields fail to save at once.
      toast.warning(recoveryAdvice.storage, { id: 'storage-warning' });
    }
  }, [key, value]); // eslint-disable-line react-hooks/exhaustive-deps

  return [value, setValue];
}
