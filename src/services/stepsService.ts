import { Platform } from 'react-native';
import {
  aggregateGroupByPeriod,
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  requestPermission,
  SdkAvailabilityStatus,
} from 'react-native-health-connect';

const STEPS_PERMISSION = { accessType: 'read', recordType: 'Steps' } as const;
const REFRESH_INTERVAL_MS = 15_000;

export type StepDay = {
  date: string;
  steps: number;
  hasRecords: boolean;
};

export type StepsSnapshot =
  | { status: 'ready'; days: StepDay[]; todaySteps: number; hasTodayRecords: boolean }
  | { status: 'no-records' }
  | { status: 'permission-required' }
  | { status: 'unavailable'; reason: 'not-installed' | 'provider-update-required' | 'initialization-failed' }
  | { status: 'unsupported' };

type Availability = Exclude<StepsSnapshot, { status: 'ready' | 'no-records' | 'permission-required' }>;

let initialization: Promise<boolean> | undefined;
let cachedSnapshot: Extract<StepsSnapshot, { status: 'ready' | 'no-records' }> | undefined;
let cachedAt = 0;
let readInFlight: Promise<Extract<StepsSnapshot, { status: 'ready' | 'no-records' }>> | undefined;

function localDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function localDayBoundaryInstant(date: Date) {
  return date.toISOString();
}

async function checkAvailability(): Promise<Availability | { status: 'available' }> {
  if (Platform.OS !== 'android') return { status: 'unsupported' };

  const sdkStatus = await getSdkStatus();
  if (sdkStatus === SdkAvailabilityStatus.SDK_UNAVAILABLE) {
    return { status: 'unavailable', reason: 'not-installed' };
  }
  if (sdkStatus === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) {
    return { status: 'unavailable', reason: 'provider-update-required' };
  }

  if (!initialization) {
    initialization = initialize().catch((error: unknown) => {
      initialization = undefined;
      throw error;
    });
  }

  if (!(await initialization)) {
    initialization = undefined;
    return { status: 'unavailable', reason: 'initialization-failed' };
  }

  return { status: 'available' };
}

async function readWeek(): Promise<Extract<StepsSnapshot, { status: 'ready' | 'no-records' }>> {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const firstDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
  const tomorrowStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

  const buckets = await aggregateGroupByPeriod({
    recordType: 'Steps',
    timeRangeFilter: {
      operator: 'between',
      startTime: localDayBoundaryInstant(firstDay),
      endTime: localDayBoundaryInstant(tomorrowStart),
    },
    timeRangeSlicer: { period: 'DAYS', length: 1 },
  });

  const bucketsByDate = new Map(buckets.map((bucket) => [bucket.startTime.slice(0, 10), bucket]));
  const days: StepDay[] = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate() + index);
    const bucket = bucketsByDate.get(localDateKey(date));
    const total = bucket?.result.COUNT_TOTAL ?? 0;
    if (!Number.isFinite(total) || total < 0) {
      throw new Error('O Health Connect retornou uma contagem de passos inválida.');
    }
    const steps = Math.floor(total);
    const hasRecords = steps > 0 || (bucket?.result.dataOrigins?.length ?? 0) > 0;

    return { date: localDateKey(date), steps, hasRecords };
  });

  const today = days.find((day) => day.date === localDateKey(todayStart));
  const hasAnyRecords = days.some((day) => day.hasRecords);

  if (!hasAnyRecords) return { status: 'no-records' };

  return {
    status: 'ready',
    days,
    todaySteps: today?.steps ?? 0,
    hasTodayRecords: today?.hasRecords ?? false,
  };
}

export async function getStepsSnapshot(): Promise<StepsSnapshot> {
  const availability = await checkAvailability();
  if (availability.status !== 'available') return availability;

  const permissions = await getGrantedPermissions();
  if (!permissions.some((permission) => permission.accessType === 'read' && permission.recordType === 'Steps')) {
    return { status: 'permission-required' };
  }

  if (cachedSnapshot && Date.now() - cachedAt < REFRESH_INTERVAL_MS) return cachedSnapshot;
  if (readInFlight) return readInFlight;

  readInFlight = readWeek();
  try {
    const snapshot = await readInFlight;
    cachedSnapshot = snapshot;
    cachedAt = Date.now();
    return snapshot;
  } finally {
    readInFlight = undefined;
  }
}

export async function requestStepsAccess(): Promise<
  | { status: 'granted' }
  | { status: 'permission-denied' }
  | Availability
> {
  const availability = await checkAvailability();
  if (availability.status !== 'available') return availability;

  await requestPermission([STEPS_PERMISSION]);
  const permissions = await getGrantedPermissions();
  if (!permissions.some((permission) => permission.accessType === 'read' && permission.recordType === 'Steps')) {
    return { status: 'permission-denied' };
  }

  cachedSnapshot = undefined;
  cachedAt = 0;
  return { status: 'granted' };
}
