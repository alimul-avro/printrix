export type Technology = "FDM" | "Resin";
export type ViewMode = "beginner" | "pro";
export type ThemeMode = "light" | "dark";
export type UnitSystem = "imperial" | "metric";
export type UiLanguage = "en" | "es" | "de" | "fr" | "bn" | "pt" | "ja";
export type CardDensity = "comfortable" | "compact";
export type RegionCode =
  | "US"
  | "UK"
  | "EU"
  | "DE"
  | "NL"
  | "PL"
  | "CA"
  | "AU"
  | "BR"
  | "IN"
  | "JP"
  | "KR"
  | "SG"
  | "AE"
  | "BD"
  | "GLOBAL";

export type ScoreKey =
  | "quality"
  | "speed"
  | "ease"
  | "reliability"
  | "business"
  | "eng"
  | "compact"
  | "repair"
  | "regional"
  | "open"
  | "future"
  | "value";

export type ScoreMap = Record<ScoreKey, number>;

export interface RawBenchmarkBreakdown {
  precision: number;
  speedFlow: number;
  thermalMaterials: number;
  mechanics: number;
  capability: number;
}

export interface SyncRunRecord {
  id: number;
  startedAt: string;
  finishedAt: string | null;
  trigger: "auto" | "manual" | "cli";
  status: "running" | "success" | "partial" | "error";
  fxUpdated: number;
  pricesChecked: number;
  pricesUpdated: number;
  newReleasesAdded: number;
  summary: string;
}

export interface ChangelogEntry {
  id: number;
  syncRunId: number | null;
  eventType: "new_release" | "price_drop" | "price_change" | "fx_update" | "spec_update";
  printerSlug: string | null;
  title: string;
  details: string;
  createdAt: string;
}

export interface PriceHistoryPoint {
  id?: number;
  printerSlug: string;
  priceUsd: number;
  recordedAt: string;
  source: string;
}

export type DealTier = "all_time_low" | "below_avg" | "fair" | "above_avg" | "tba";

export interface DealSummary {
  tier: DealTier;
  label: string;
  avgUsd: number | null;
  minUsd: number | null;
  maxUsd: number | null;
  savingsPct: number;
  verdict: string;
}

export interface PrinterReview {
  id: number;
  printerSlug: string;
  author: string;
  regionCode: RegionCode;
  skillLevel: "Beginner" | "Intermediate" | "Pro";
  rating: number;
  title: string;
  pros: string;
  cons: string;
  monthsOwned: number;
  helpfulCount: number;
  createdAt: string;
}

export interface PrinterQuestion {
  id: number;
  printerSlug: string;
  author: string;
  question: string;
  answer: string | null;
  answeredBy: string | null;
  createdAt: string;
}

export interface BrandSummary {
  brand: string;
  totalModels: number;
  fdmCount: number;
  resinCount: number;
  topRawBenchmark: number;
  avgRawBenchmark: number;
  avgEase: number;
  avgOpenSource: number;
  avgValue: number;
  flagshipSlug: string;
  flagshipModel: string;
  flagshipImage: string | null;
  minPriceUsd: number | null;
  maxPriceUsd: number | null;
  warehouses: RegionCode[];
  summary: string;
  watchOut: string;
}

export interface PriceAlert {
  id: number;
  printerSlug: string;
  targetUsd: number;
  regionCode: RegionCode;
  note: string;
  triggered: boolean;
  createdAt: string;
}

export interface CommunityPollOption {
  slug: string;
  label: string;
  votes: number;
}

export interface CommunityPoll {
  id: string;
  title: string;
  subtitle: string;
  options: CommunityPollOption[];
  totalVotes: number;
}

export interface SpecCorrection {
  id: number;
  printerSlug: string;
  field: string;
  suggestedValue: string;
  sourceUrl: string;
  submittedBy: string;
  status: "open" | "reviewed";
  createdAt: string;
}

export interface TrendingPrinter {
  printerSlug: string;
  views: number;
  compares: number;
  score: number;
}

export interface GaragePrinter {
  id: number;
  printerSlug: string;
  nickname: string;
  purchasedAt: string;
  nozzleMm: number;
  printHours: number;
  lastMaintainedHours: number;
  notes: string;
  createdAt: string;
}

export interface SpoolItem {
  id: number;
  brand: string;
  material: string;
  colorName: string;
  colorHex: string;
  remainingG: number;
  totalG: number;
  costLocal: number;
  driedAt: string;
  createdAt: string;
}

export interface WishlistItem {
  id: number;
  title: string;
  category: "Printer" | "Feature" | "Material";
  description: string;
  votes: number;
  createdAt: string;
}

export interface HealthAuditReport {
  totalPrinters: number;
  validPhotos: number;
  missingPhotos: string[];
  totalReviews: number;
  totalQuestions: number;
  openCorrections: number;
  activeAlerts: number;
  lastSyncIso: string | null;
  healthScore: number;
}

export interface CountryConfig {
  code: RegionCode;
  name: string;
  shortName: string;
  flag: string;
  priority: boolean;
  currency: string;
  symbol: string;
  fxRate: number; // Units of local currency per 1 USD
  taxNote: string;
  taxMultiplier: number; // Domestic retail price multiplier relative to US MSRP
  importMultiplier: number; // Used if item is not stocked locally
  voltage: string;
  plugType: string;
  defaultUnits: UnitSystem;
  electricityRate: number; // Local currency per kWh
  filamentKgCost: number; // Typical 1 kg PLA spool cost in local currency
  resinLiterCost: number; // Typical 1 L standard resin cost in local currency
  topRetailers: string[];
  googleDomain: string;
}

export interface RegionalListing {
  id?: number;
  printerSlug: string;
  regionCode: RegionCode;
  retailer: string;
  priceLocal: number | null;
  currency: string;
  url: string;
  dealType: string; // "printer only" | "combo bundle" | "pre-order" | "check shop" | "wash & cure bundle"
  inStock: boolean;
  isOfficial: boolean;
  note?: string;
}

export interface PrinterSoftware {
  slicer: string;
  altSlicers: string;
  phoneApp: string;
  appKind: "yes" | "web" | "none" | "unknown";
  phoneSummary: string;
  lanOnly: boolean;
  cloudRequired: boolean;
}

export interface Printer {
  slug: string;
  brand: string;
  model: string;
  technology: Technology;
  status: "Available" | "Pre-order / new" | "Announced";
  released: number | null;
  priceUsd: number | null;
  listUsd: number | null;
  imageUrl: string | null;
  storeUrl: string;
  specUrl: string;
  reviewUrl: string;

  // Frame, motion & optics
  motion: string;
  enclosure: "Enclosed" | "Open" | "Optional" | "Hood (UV)" | "Unknown";
  chamberHeating: string;
  heatedChamber: boolean;
  chamberTempC: number | null;

  // Build volume & dimensions
  buildX: number | null;
  buildY: number | null;
  buildZ: number | null;
  buildLitres: number | null;
  footprintW: number | null;
  footprintD: number | null;
  footprintH: number | null;
  weightKg: number | null;

  // Performance & hardware
  maxSpeed: number | null; // mm/s for FDM, mm/hr for Resin
  maxAccel: number | null;
  maxFlow: number | null;
  hotendMax: number | null;
  bedMax: number | null;
  nozzle: string;
  hardenedNozzle: boolean;
  extruderType: string;
  quickSwapNozzle: boolean;
  layerResMicrons: string;
  xyResolutionUm: number | null; // Resin XY microns or FDM precision note
  powerWatts: number | null;

  // Materials & features
  materials: string[];
  materialsText: string;
  multiMaterial: string;
  multiMaterialBool: boolean;
  multiMaterialSystem: "none" | "ams_box" | "toolchanger" | "idex" | "dual_extruder";
  autoLeveling: boolean;
  camera: boolean;
  aiDetection: boolean;
  airFilter: string;
  bedSurface: string;
  connectivity: string;
  firmware: string;
  noiseDb: number | null;
  assemblyMins: number | null;
  warranty: string;

  // Scores (1-10) & Objective Benchmarks (0-100)
  scores: ScoreMap;
  rawBenchmarkScore: number;
  budgetScore: number;
  regionalSupport: Partial<Record<RegionCode, number>>;
  lastSyncedAt?: string | null;

  // Editorial notes
  note: string;
  watch: string;
  upcomingNote: string;
  isUpcoming: boolean;
  dataNote: string;

  // Joined structures
  software: PrinterSoftware;
  listings: RegionalListing[];
  deal?: DealSummary;
  ratingAvg?: number | null;
  reviewCount?: number;
}

export interface ComputedRegionPrice {
  amount: number | null;
  formatted: string;
  usdFormatted: string;
  isVerifiedLocal: boolean;
  isImportEstimate: boolean;
  badgeText: string;
  taxCaption: string;
  dealType: string;
  primaryRetailer: string | null;
  primaryUrl: string;
  allListings: RegionalListing[];
  starterExtrasLocal: number;
  starterTotalFormatted: string;
  starterItemsSummary: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  aliases: string[];
  group: string;
  verdict: "Must-Have" | "Nice to Have" | "Pro Only" | "Safety Critical";
  meaning: string;
  realLifeExample: string;
  whyItMatters: string;
}

export interface MaterialGuideItem {
  code: string;
  name: string;
  technology: Technology;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  realWorldItems: string;
  strength: number; // 1-5
  heatResistance: number; // 1-5
  flexibility: number; // 1-5
  odorSafety: string;
  requirements: string;
  bestFor: string;
  avoidIf: string;
}

export interface ShortlistItem {
  printerSlug: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedComparison {
  id: number;
  name: string;
  slugs: string[];
  regionCode: RegionCode;
  createdAt: string;
}

export interface SavedPreset {
  id: number;
  name: string;
  weights: ScoreMap;
  createdAt: string;
}

export interface FilterState {
  search: string;
  goal: string;
  technology: "all" | Technology;
  roomPlace: "any" | "bedroom" | "living" | "garage";
  handsOn: "any" | "plugplay" | "some" | "tinker";
  enclosure: "any" | "Enclosed" | "Open" | "Optional" | "Hood (UV)";
  multiColor: "any" | "yes" | "toolchanger";
  localOnly: boolean;
  includeUpcoming: boolean;
  brand: string;
  material: string;
  minBuildMm: number;
  maxPriceLocal: number | null;
  minHotendC: number | null;
  heatedChamberOnly: boolean;
  hardenedNozzleOnly: boolean;
  cameraOnly: boolean;
  lanOnly: boolean;
  openSourceMin: number;
  maxNoiseDb: number | null;
  hotDealsOnly: boolean;
  sortBy:
    | "match"
    | "raw_benchmark"
    | "budget_champ"
    | "best_deal"
    | "price_per_litre"
    | "price_per_point"
    | "price_asc"
    | "price_desc"
    | "build_desc"
    | "speed_desc"
    | "ease_desc"
    | "newest";
}

export interface TunnelStatus {
  running: boolean;
  url: string | null;
  qrSvg: string | null;
  localUrl: string;
  startedAt: string | null;
  error: string | null;
}
