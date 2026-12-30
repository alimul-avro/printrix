import type { ComputedRegionPrice, CountryConfig, Printer, RegionCode, RegionalListing } from "./types.js";

export const DEFAULT_REGION: RegionCode = "US";

export const DEFAULT_COUNTRIES: CountryConfig[] = [
  {
    code: "US",
    name: "United States",
    shortName: "US",
    flag: "US",
    priority: true,
    currency: "USD",
    symbol: "$",
    fxRate: 1.0,
    taxNote: "Pre-tax US MSRP (local sales tax varies by state)",
    taxMultiplier: 1.0,
    importMultiplier: 1.15,
    voltage: "110–120V / 60Hz",
    plugType: "Type A / B (North America)",
    defaultUnits: "imperial",
    electricityRate: 0.17,
    filamentKgCost: 19,
    resinLiterCost: 26,
    topRetailers: ["Official US Store", "Amazon US", "Micro Center", "MatterHackers", "Printed Solid"],
    googleDomain: "google.com",
  },
  {
    code: "UK",
    name: "United Kingdom",
    shortName: "UK",
    flag: "UK",
    priority: true,
    currency: "GBP",
    symbol: "£",
    fxRate: 0.79,
    taxNote: "Includes 20% UK VAT estimate",
    taxMultiplier: 1.12,
    importMultiplier: 1.24,
    voltage: "230V / 50Hz",
    plugType: "Type G (UK 3-pin)",
    defaultUnits: "metric",
    electricityRate: 0.26,
    filamentKgCost: 17,
    resinLiterCost: 24,
    topRetailers: ["Official UK Store", "3DJake UK", "Amazon UK", "Box.co.uk", "Technology Outlet"],
    googleDomain: "google.co.uk",
  },
  {
    code: "EU",
    name: "Europe (EU)",
    shortName: "EU",
    flag: "EU",
    priority: true,
    currency: "EUR",
    symbol: "€",
    fxRate: 0.93,
    taxNote: "Includes typical EU VAT (~19–21%)",
    taxMultiplier: 1.12,
    importMultiplier: 1.24,
    voltage: "230V / 50Hz",
    plugType: "Type C / F (Schuko)",
    defaultUnits: "metric",
    electricityRate: 0.29,
    filamentKgCost: 20,
    resinLiterCost: 27,
    topRetailers: ["Official EU Store", "3DJake EU", "Amazon DE", "Prusa EU", "3DPrima"],
    googleDomain: "google.de",
  },
  {
    code: "DE",
    name: "Germany",
    shortName: "DE",
    flag: "DE",
    priority: false,
    currency: "EUR",
    symbol: "€",
    fxRate: 0.93,
    taxNote: "Includes 19% German MwSt (VAT)",
    taxMultiplier: 1.11,
    importMultiplier: 1.22,
    voltage: "230V / 50Hz",
    plugType: "Type F (Schuko)",
    defaultUnits: "metric",
    electricityRate: 0.34,
    filamentKgCost: 19,
    resinLiterCost: 26,
    topRetailers: ["3DJake DE", "Amazon DE", "3DMensionals", "Prusa EU"],
    googleDomain: "google.de",
  },
  {
    code: "NL",
    name: "Netherlands",
    shortName: "NL",
    flag: "NL",
    priority: false,
    currency: "EUR",
    symbol: "€",
    fxRate: 0.93,
    taxNote: "Includes 21% Dutch BTW (VAT)",
    taxMultiplier: 1.13,
    importMultiplier: 1.24,
    voltage: "230V / 50Hz",
    plugType: "Type F (Schuko)",
    defaultUnits: "metric",
    electricityRate: 0.31,
    filamentKgCost: 20,
    resinLiterCost: 27,
    topRetailers: ["123-3D.nl", "3DJake NL", "Amazon NL", "Prusa EU"],
    googleDomain: "google.nl",
  },
  {
    code: "PL",
    name: "Poland",
    shortName: "PL",
    flag: "PL",
    priority: false,
    currency: "PLN",
    symbol: "zł ",
    fxRate: 4.02,
    taxNote: "Includes 23% Polish VAT estimate",
    taxMultiplier: 1.14,
    importMultiplier: 1.25,
    voltage: "230V / 50Hz",
    plugType: "Type E (Poland)",
    defaultUnits: "metric",
    electricityRate: 1.15,
    filamentKgCost: 75,
    resinLiterCost: 115,
    topRetailers: ["Botland", "Allegro", "3DJake PL", "Prusa EU"],
    googleDomain: "google.pl",
  },
  {
    code: "CA",
    name: "Canada",
    shortName: "CA",
    flag: "CA",
    priority: false,
    currency: "CAD",
    symbol: "CA$",
    fxRate: 1.38,
    taxNote: "Pre-tax CAD estimate (GST/HST varies by province)",
    taxMultiplier: 1.04,
    importMultiplier: 1.18,
    voltage: "120V / 60Hz",
    plugType: "Type A / B (North America)",
    defaultUnits: "metric",
    electricityRate: 0.16,
    filamentKgCost: 26,
    resinLiterCost: 36,
    topRetailers: ["Official CA Store", "Amazon CA", "DigitMakers", "3D Printing Canada", "Shop3D.ca"],
    googleDomain: "google.ca",
  },
  {
    code: "AU",
    name: "Australia",
    shortName: "AU",
    flag: "AU",
    priority: false,
    currency: "AUD",
    symbol: "A$",
    fxRate: 1.54,
    taxNote: "Includes 10% Australian GST estimate",
    taxMultiplier: 1.1,
    importMultiplier: 1.22,
    voltage: "230V / 50Hz",
    plugType: "Type I (Australia)",
    defaultUnits: "metric",
    electricityRate: 0.33,
    filamentKgCost: 29,
    resinLiterCost: 42,
    topRetailers: ["Official AU Store", "3D Printer Superstore", "Phaser FPV", "Amazon AU"],
    googleDomain: "google.com.au",
  },
  {
    code: "BR",
    name: "Brazil",
    shortName: "BR",
    flag: "BR",
    priority: false,
    currency: "BRL",
    symbol: "R$",
    fxRate: 5.85,
    taxNote: "Includes local BR retail / import tax estimate",
    taxMultiplier: 1.38,
    importMultiplier: 1.65,
    voltage: "127V / 220V (varies by city)",
    plugType: "Type N (Brazil)",
    defaultUnits: "metric",
    electricityRate: 0.92,
    filamentKgCost: 115,
    resinLiterCost: 185,
    topRetailers: ["3D Lab BR", "Mercado Livre", "Amazon BR", "Slim 3D"],
    googleDomain: "google.com.br",
  },
  {
    code: "IN",
    name: "India",
    shortName: "IN",
    flag: "IN",
    priority: false,
    currency: "INR",
    symbol: "₹",
    fxRate: 85.0,
    taxNote: "Includes 18% India GST + local distributor markup est.",
    taxMultiplier: 1.18,
    importMultiplier: 1.38,
    voltage: "230V / 50Hz",
    plugType: "Type C / D / M (India)",
    defaultUnits: "metric",
    electricityRate: 8.0,
    filamentKgCost: 1350,
    resinLiterCost: 2400,
    topRetailers: ["Robu.in", "Wol3D", "3Ding", "Amazon IN"],
    googleDomain: "google.co.in",
  },
  {
    code: "JP",
    name: "Japan",
    shortName: "JP",
    flag: "JP",
    priority: false,
    currency: "JPY",
    symbol: "¥",
    fxRate: 152.0,
    taxNote: "Includes 10% Japan Consumption Tax",
    taxMultiplier: 1.1,
    importMultiplier: 1.2,
    voltage: "100V / 50–60Hz",
    plugType: "Type A (Japan 100V)",
    defaultUnits: "metric",
    electricityRate: 31.0,
    filamentKgCost: 2900,
    resinLiterCost: 4200,
    topRetailers: ["Official JP Store", "Amazon JP", "SK Honpo", "Sanステラ"],
    googleDomain: "google.co.jp",
  },
  {
    code: "KR",
    name: "South Korea",
    shortName: "KR",
    flag: "KR",
    priority: false,
    currency: "KRW",
    symbol: "₩",
    fxRate: 1390.0,
    taxNote: "Includes 10% Korea VAT estimate",
    taxMultiplier: 1.1,
    importMultiplier: 1.22,
    voltage: "220V / 60Hz",
    plugType: "Type C / F (Korea)",
    defaultUnits: "metric",
    electricityRate: 165.0,
    filamentKgCost: 24000,
    resinLiterCost: 36000,
    topRetailers: ["Coupang", "Naver Shopping", "Official KR Store", "3DAll"],
    googleDomain: "google.co.kr",
  },
  {
    code: "SG",
    name: "Singapore",
    shortName: "SG",
    flag: "SG",
    priority: false,
    currency: "SGD",
    symbol: "S$",
    fxRate: 1.34,
    taxNote: "Includes 9% Singapore GST estimate",
    taxMultiplier: 1.09,
    importMultiplier: 1.18,
    voltage: "230V / 50Hz",
    plugType: "Type G (UK 3-pin)",
    defaultUnits: "metric",
    electricityRate: 0.32,
    filamentKgCost: 26,
    resinLiterCost: 38,
    topRetailers: ["Official Asia Store", "Amazon SG", "3D Aura", "Shopee SG"],
    googleDomain: "google.com.sg",
  },
  {
    code: "AE",
    name: "UAE (Dubai)",
    shortName: "UAE",
    flag: "AE",
    priority: false,
    currency: "AED",
    symbol: "AED ",
    fxRate: 3.67,
    taxNote: "Includes 5% UAE VAT estimate",
    taxMultiplier: 1.08,
    importMultiplier: 1.2,
    voltage: "230V / 50Hz",
    plugType: "Type G (UK 3-pin)",
    defaultUnits: "metric",
    electricityRate: 0.38,
    filamentKgCost: 75,
    resinLiterCost: 110,
    topRetailers: ["Amazon AE", "3D Store UAE", "Gulf 3D", "Official Global Store"],
    googleDomain: "google.ae",
  },
  {
    code: "BD",
    name: "Bangladesh",
    shortName: "BD",
    flag: "BD",
    priority: false,
    currency: "BDT",
    symbol: "৳",
    fxRate: 125.0,
    taxNote: "BD local shop price or ~45% import/customs estimate",
    taxMultiplier: 1.0,
    importMultiplier: 1.45,
    voltage: "220V / 50Hz",
    plugType: "Type C / D / G (220V)",
    defaultUnits: "metric",
    electricityRate: 9.5,
    filamentKgCost: 1850,
    resinLiterCost: 3400,
    topRetailers: ["PrototypeBD", "Costareen", "Electronics.com.bd", "BDTronics"],
    googleDomain: "google.com.bd",
  },
  {
    code: "GLOBAL",
    name: "Global / Other",
    shortName: "Global",
    flag: "GLB",
    priority: false,
    currency: "USD",
    symbol: "$",
    fxRate: 1.0,
    taxNote: "Base USD manufacturer store price before local shipping/tax",
    taxMultiplier: 1.0,
    importMultiplier: 1.25,
    voltage: "Check dual-voltage PSU (110V/230V switch)",
    plugType: "Region-specific IEC C13 power cord",
    defaultUnits: "metric",
    electricityRate: 0.18,
    filamentKgCost: 20,
    resinLiterCost: 28,
    topRetailers: ["Official Maker Store", "Global Distributors"],
    googleDomain: "google.com",
  },
];

export function formatMoney(amount: number | null | undefined, country: CountryConfig): string {
  if (amount == null || Number.isNaN(amount)) return "TBA";
  const rounded = Math.round(amount);
  const locale = country.code === "BD" || country.code === "IN" ? "en-IN" : "en-US";
  return `${country.symbol}${rounded.toLocaleString(locale)}`;
}

export function formatUsd(amount: number | null | undefined): string {
  if (amount == null || Number.isNaN(amount)) return "TBA";
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

export function getCountryByCode(countries: CountryConfig[], code: RegionCode): CountryConfig {
  return countries.find((c) => c.code === code) ?? countries[0] ?? DEFAULT_COUNTRIES[0];
}

// Brand warehouse footprint per region
const BRAND_WAREHOUSES: Record<string, RegionCode[]> = {
  "Bambu Lab": ["US", "UK", "EU", "DE", "NL", "PL", "CA", "AU", "JP", "KR", "SG", "IN", "AE", "GLOBAL"],
  Creality: ["US", "UK", "EU", "DE", "NL", "PL", "CA", "AU", "BR", "IN", "JP", "KR", "SG", "AE", "GLOBAL"],
  Elegoo: ["US", "UK", "EU", "DE", "NL", "PL", "CA", "AU", "BR", "IN", "JP", "KR", "SG", "AE", "GLOBAL"],
  Anycubic: ["US", "UK", "EU", "DE", "NL", "PL", "CA", "AU", "BR", "IN", "JP", "KR", "SG", "AE", "GLOBAL"],
  Prusa: ["EU", "DE", "NL", "PL", "US", "UK", "CA", "AU", "JP", "KR", "GLOBAL"],
  Sinterit: ["PL", "EU", "DE", "US", "UK", "GLOBAL"],
  QIDI: ["US", "UK", "EU", "DE", "CA", "AU", "JP", "GLOBAL"],
  Flashforge: ["US", "UK", "EU", "DE", "CA", "AU", "IN", "JP", "SG", "GLOBAL"],
  Sovol: ["US", "UK", "EU", "DE", "CA", "JP", "GLOBAL"],
  FLSUN: ["US", "UK", "EU", "DE", "GLOBAL"],
  Snapmaker: ["US", "UK", "EU", "DE", "CA", "AU", "JP", "SG", "GLOBAL"],
  Raise3D: ["US", "UK", "EU", "DE", "JP", "SG", "AE", "GLOBAL"],
  UltiMaker: ["EU", "DE", "US", "UK", "JP", "SG", "AE", "GLOBAL"],
  RatRig: ["EU", "DE", "UK", "US", "GLOBAL"],
  Voron: ["US", "UK", "EU", "DE", "CA", "AU", "JP", "SG", "GLOBAL"],
  Longer: ["US", "EU", "DE", "GLOBAL"],
  Phrozen: ["US", "UK", "EU", "DE", "AU", "JP", "SG", "IN", "GLOBAL"],
  Uniformation: ["US", "UK", "EU", "DE", "CA", "AU", "GLOBAL"],
  HeyGears: ["US", "EU", "DE", "UK", "SG", "GLOBAL"],
  Formlabs: ["US", "UK", "EU", "DE", "CA", "AU", "JP", "SG", "AE", "IN", "GLOBAL"],
  Peopoly: ["US", "UK", "EU", "DE", "GLOBAL"],
  LulzBot: ["US", "CA", "UK", "GLOBAL"],
  Markforged: ["US", "UK", "EU", "DE", "JP", "SG", "AE", "GLOBAL"],
  Biqu: ["US", "UK", "EU", "DE", "GLOBAL"],
  eufyMake: ["US", "UK", "EU", "DE", "CA", "JP", "GLOBAL"],
  Comgrow: ["US", "CA", "UK", "EU", "DE", "GLOBAL"],
  Artillery: ["US", "UK", "EU", "DE", "CA", "GLOBAL"],
  Kingroon: ["US", "UK", "EU", "DE", "GLOBAL"],
  TwoTrees: ["US", "UK", "EU", "DE", "GLOBAL"],
  Modix: ["US", "UK", "EU", "DE", "GLOBAL"],
};

export function brandStocksInRegion(brand: string, region: RegionCode): boolean {
  const list = BRAND_WAREHOUSES[brand] ?? ["US", "EU", "GLOBAL"];
  return list.includes(region);
}

export function buildSearchShopUrl(printer: Printer, country: CountryConfig, retailer?: string): string {
  const qTerm = encodeURIComponent(`${printer.brand} ${printer.model} 3D printer`);
  if (retailer === "Amazon US") return `https://www.amazon.com/s?k=${qTerm}`;
  if (retailer === "Amazon UK") return `https://www.amazon.co.uk/s?k=${qTerm}`;
  if (retailer === "Amazon DE") return `https://www.amazon.de/s?k=${qTerm}`;
  if (retailer === "Amazon CA") return `https://www.amazon.ca/s?k=${qTerm}`;
  if (retailer === "Amazon AU") return `https://www.amazon.com.au/s?k=${qTerm}`;
  if (retailer === "Amazon IN") return `https://www.amazon.in/s?k=${qTerm}`;
  if (retailer === "Amazon JP") return `https://www.amazon.co.jp/s?k=${qTerm}`;
  if (retailer === "Amazon SG") return `https://www.amazon.sg/s?k=${qTerm}`;
  if (retailer === "Amazon AE") return `https://www.amazon.ae/s?k=${qTerm}`;
  if (retailer === "Robu.in") return `https://robu.in/?s=${encodeURIComponent(`${printer.brand} ${printer.model}`)}&post_type=product`;
  if (retailer === "Micro Center") return `https://www.microcenter.com/search/search_results.aspx?Ntt=${encodeURIComponent(`${printer.brand} ${printer.model}`)}`;
  if (retailer === "MatterHackers") return `https://www.matterhackers.com/s/store?q=${encodeURIComponent(`${printer.brand} ${printer.model}`)}`;
  if (retailer === "3DJake UK") return `https://www.3djake.uk/search?keyword=${encodeURIComponent(`${printer.brand} ${printer.model}`)}`;
  if (retailer === "3DJake EU" || retailer === "3DJake DE") return `https://www.3djake.de/suche?keyword=${encodeURIComponent(`${printer.brand} ${printer.model}`)}`;
  const query = encodeURIComponent(
    retailer ? `${printer.brand} ${printer.model} 3D printer ${retailer}` : `buy ${printer.brand} ${printer.model} 3D printer ${country.name}`
  );
  return `https://www.${country.googleDomain}/search?tbm=shop&q=${query}`;
}

export function resolveRegionalPrice(printer: Printer, country: CountryConfig): ComputedRegionPrice {
  const regionListings = (printer.listings ?? []).filter((l) => l.regionCode === country.code);
  const directListing = regionListings.find((l) => l.priceLocal != null) ?? regionListings[0];

  const isRegionalWarehouse = country.code !== "BD" && brandStocksInRegion(printer.brand, country.code);

  let amount: number | null = null;
  let isVerifiedLocal = false;
  let isImportEstimate = false;
  let badgeText = "Global MSRP";
  let taxCaption = country.taxNote;
  let dealType = directListing?.dealType ?? "printer only";

  if (directListing && directListing.priceLocal != null) {
    amount = directListing.priceLocal;
    isVerifiedLocal = true;
    badgeText = `${directListing.retailer}`;
    taxCaption = directListing.note || `${directListing.retailer} (${dealType})`;
  } else if (printer.priceUsd != null) {
    if (country.code === "US") {
      amount = printer.priceUsd;
      isVerifiedLocal = isRegionalWarehouse;
      badgeText = isRegionalWarehouse ? "US Warehouse" : "Direct Order";
    } else if (country.code === "BD") {
      amount = Math.round(printer.priceUsd * country.fxRate * country.importMultiplier);
      isVerifiedLocal = false;
      isImportEstimate = true;
      badgeText = "Est. Import (BD)";
      taxCaption = `Est. landed cost: USD × ${country.fxRate} × ${country.importMultiplier} (shipping + duty + VAT)`;
    } else if (country.code === "GLOBAL") {
      amount = printer.priceUsd;
      isVerifiedLocal = true;
      badgeText = "Global MSRP";
    } else {
      const mult = isRegionalWarehouse ? country.taxMultiplier : country.importMultiplier;
      const step = country.fxRate >= 50 ? 100 : 5;
      amount = Math.round((printer.priceUsd * country.fxRate * mult) / step) * step;
      isVerifiedLocal = isRegionalWarehouse;
      isImportEstimate = !isRegionalWarehouse;
      badgeText = isRegionalWarehouse ? `${country.shortName} Direct` : "Import Estimate";
    }
  } else {
    badgeText = "Price TBA";
    taxCaption = "Announced model — price not published yet";
  }

  const assembled: RegionalListing[] = [...regionListings];
  const existingRetailers = new Set(assembled.map((l) => l.retailer));

  if (printer.storeUrl && !existingRetailers.has("Official Store")) {
    assembled.push({
      printerSlug: printer.slug,
      regionCode: country.code,
      retailer: `Official ${country.shortName === "BD" ? "Global" : country.shortName} Store`,
      priceLocal: amount,
      currency: country.currency,
      url: printer.storeUrl,
      dealType: "printer only",
      inStock: printer.status === "Available",
      isOfficial: true,
    });
  }

  const extraRetailersByRegion: Partial<Record<RegionCode, string[]>> = {
    US: ["Amazon US", "Micro Center", "MatterHackers"],
    UK: ["3DJake UK", "Amazon UK"],
    EU: ["3DJake EU", "Amazon DE"],
    DE: ["3DJake DE", "Amazon DE"],
    NL: ["3DJake EU", "Amazon DE"],
    PL: ["3DJake EU"],
    CA: ["Amazon CA"],
    AU: ["Amazon AU"],
    BR: ["Amazon US"],
    IN: ["Robu.in", "Amazon IN"],
    JP: ["Amazon JP"],
    KR: ["Amazon JP"],
    SG: ["Amazon SG"],
    AE: ["Amazon AE"],
  };

  for (const ret of extraRetailersByRegion[country.code] ?? []) {
    if (!existingRetailers.has(ret)) {
      assembled.push({
        printerSlug: printer.slug,
        regionCode: country.code,
        retailer: ret,
        priceLocal: null,
        currency: country.currency,
        url: buildSearchShopUrl(printer, country, ret),
        dealType: "check shop",
        inStock: printer.status === "Available",
        isOfficial: false,
      });
    }
  }

  const starterExtrasLocal =
    printer.technology === "Resin"
      ? Math.round(country.resinLiterCost * 1.5 + 140 * country.fxRate)
      : Math.round(country.filamentKgCost * 2 + 25 * country.fxRate);

  const starterItemsSummary =
    printer.technology === "Resin"
      ? "1.5 L resin + Wash & Cure station + nitrile gloves + 99% IPA"
      : "2 kg PLA starter spools + flush cutters + spare nozzle";

  const starterTotal = amount != null ? amount + starterExtrasLocal : null;
  const primary = assembled[0];

  return {
    amount,
    formatted: formatMoney(amount, country),
    usdFormatted: formatUsd(printer.priceUsd),
    isVerifiedLocal,
    isImportEstimate,
    badgeText,
    taxCaption,
    dealType,
    primaryRetailer: primary?.retailer ?? null,
    primaryUrl: primary?.url ?? printer.storeUrl ?? buildSearchShopUrl(printer, country),
    allListings: assembled,
    starterExtrasLocal,
    starterTotalFormatted: formatMoney(starterTotal, country),
    starterItemsSummary,
  };
}

export function getRegionalSupportScore(printer: Printer, region: RegionCode): number {
  const override = printer.regionalSupport?.[region];
  if (typeof override === "number") return override;
  if (region === "BD") return printer.scores.regional;
  const hasWarehouse = brandStocksInRegion(printer.brand, region);
  if ((region === "EU" || region === "DE") && (printer.brand === "Prusa" || printer.brand === "UltiMaker" || printer.brand === "RatRig")) {
    return 9.6;
  }
  if (
    region === "US" &&
    ["Bambu Lab", "Formlabs", "LulzBot", "Markforged", "Creality", "Elegoo", "Prusa"].includes(printer.brand)
  ) {
    return 9.0;
  }
  if (hasWarehouse) return Math.max(7.8, Math.min(9.2, printer.scores.reliability));
  return 5.8;
}
