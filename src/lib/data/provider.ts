import type {
  ActivityEvent,
  Alert,
  AllocateInput,
  Allocation,
  Bed,
  CreatePatientInput,
  Patient,
  ReleaseInput,
} from "@/types";
import { demoProvider } from "./demo-provider";
import { liveProvider } from "./live-provider";

export interface DataProvider {
  getBeds(): Promise<Bed[]>;
  getPatients(): Promise<Patient[]>;
  getAlerts(): Promise<Alert[]>;
  getActivity(): Promise<ActivityEvent[]>;
  allocate(input: AllocateInput): Promise<Allocation>;
  release(input: ReleaseInput): Promise<void>;
  addPatient(input: CreatePatientInput): Promise<Patient>;
  subscribe(listener: () => void): () => void;
  resetDemo?: () => void;
}

export type DataSourceMode = "demo" | "live";

export function getDataSourceMode(): DataSourceMode {
  return process.env.NEXT_PUBLIC_DATA_SOURCE === "live" ? "live" : "demo";
}

export function getDataProvider(): DataProvider {
  return getDataSourceMode() === "live" ? liveProvider : demoProvider;
}

export const dataProvider: DataProvider = getDataProvider();
