// AsyncStorage em memória, com falhas injetáveis para simular disco/app interrompido.
type Op = 'getItem' | 'setItem';

const store = new Map<string, string>();
const failures: Record<Op, number> = { getItem: 0, setItem: 0 };

const AsyncStorage = {
  async getItem(key: string): Promise<string | null> {
    if (failures.getItem > 0) {
      failures.getItem -= 1;
      throw new Error('getItem falhou');
    }
    await Promise.resolve();
    return store.get(key) ?? null;
  },
  async setItem(key: string, value: string): Promise<void> {
    if (failures.setItem > 0) {
      failures.setItem -= 1;
      throw new Error('setItem falhou');
    }
    await Promise.resolve();
    store.set(key, value);
  },
  async removeItem(key: string): Promise<void> {
    store.delete(key);
  },
};

export const storageControl = {
  failNext(op: Op, times = 1) {
    failures[op] = times;
  },
  reset() {
    store.clear();
    failures.getItem = 0;
    failures.setItem = 0;
  },
  raw: (key: string) => store.get(key) ?? null,
  set: (key: string, value: string) => void store.set(key, value),
  keys: () => [...store.keys()],
};

export default AsyncStorage;
