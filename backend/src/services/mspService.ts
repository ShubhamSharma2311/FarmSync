// src/services/MSPService.ts
import axios from "axios";
import MSPData from "../models/Marketplace/MSPData";
import { redisClient } from "../config/redis";

// ===== REAL OGD (data.gov.in) client with actual working credentials =====
const OGD_BASE = process.env.DATASET_URL ?? "https://api.data.gov.in/resource";
const GOVT_API_KEY = process.env.GOV_API_KEY || "579b464db66ec23bdd0000011ce0a4709ecc4b1972205302449efba8"; // Real working API key

// REAL MSP APIs from Government
const OGD_MSP_PRICE_RESOURCE_ID = "4c1a1ae6-a6e0-49d9-86a5-773ea04fab52"; // Latest MSP PRICES 2014-15 to 2023-24 (₹/quintal)
const OGD_PROCUREMENT_RESOURCE_ID = process.env.OGD_MSP_RESOURCE_ID || "ad11fb99-83d3-4c2d-a6f4-a07dd983f6ca"; // Procurement quantities

console.log("🔧 OGD Configuration:");
console.log(`📍 Base URL: ${OGD_BASE}`);
console.log(`🔑 API Key: ${GOVT_API_KEY.slice(0, 10)}...${GOVT_API_KEY.slice(-10)}`);
console.log(`💰 MSP Price API (2023-24): ${OGD_MSP_PRICE_RESOURCE_ID}`);
console.log(`📊 Procurement API: ${OGD_PROCUREMENT_RESOURCE_ID}`);

type OgdPage<T> = {
  records?: T[];
  count?: number;
  success?: boolean;
  [k: string]: unknown;
};

async function ogdFetchPage<T>(
  resourceId: string,
  opts: { offset?: number; limit?: number; filters?: Record<string, string> } = {}
): Promise<OgdPage<T>> {
  const { offset = 0, limit = 100, filters = {} } = opts;
  if (!GOVT_API_KEY) throw new Error("Missing OGD_API_KEY");
  const url = `${OGD_BASE}/${resourceId}`;
  const params: Record<string, string> = {
    "api-key": GOVT_API_KEY,
    format: "json",
    offset: String(offset),
    limit: String(limit),
  };
  for (const [k, v] of Object.entries(filters)) {
    params[`filters[${k}]`] = v;
  }
  const { data } = await axios.get<OgdPage<T>>(url, { params, timeout: 15000 });
  return data;
}

async function ogdFetchAll<T>(
  resourceId: string,
  opts: { pageSize?: number; filters?: Record<string, string>; maxPages?: number } = {}
): Promise<T[]> {
  const pageSize = opts.pageSize ?? 100;
  const maxPages = opts.maxPages ?? 200; // safety cap
  const filters = opts.filters ?? {};
  const out: T[] = [];
  for (let page = 0; page < maxPages; page++) {
    const p = await ogdFetchPage<T>(resourceId, {
      offset: page * pageSize,
      limit: pageSize,
      filters,
    });
    const recs = p.records ?? [];
    out.push(...recs);
    if (recs.length < pageSize) break;
    await new Promise((r) => setTimeout(r, 800)); // gentle rate limiting
  }
  return out;
}

// ===== Existing config (kept for optional fallbacks) =====
const GOVERNMENT_API_CONFIG = {
  AGMARKNET: {
    BASE_URL: "https://agmarknet.gov.in",
    ENDPOINTS: {
      SEARCH_COMMODITY: "/SearchCmmMkt.aspx",
      DAILY_PRICES: "/PriceAndArrivals/DateWisePrice.aspx",
      MARKET_WISE: "/PriceAndArrivals/CommodityWisePrice.aspx",
    },
  },
  ENAM: {
    BASE_URL: "https://enam.gov.in",
    API_BASE: "https://enam.gov.in/web/resources",
    ENDPOINTS: {
      PRICES: "/commodity-prices",
      TRADING_DATA: "/e-trading",
      MARKET_DATA: "/market-data",
    },
  },
  AGRI_MARKETING: {
    BASE_URL: "https://agmarketing.nic.in",
    PRICE_API: "/PriceTrends.aspx",
  },
  TIMEOUT: 15000,
  RETRY_COUNT: 3,
  RATE_LIMIT_DELAY: 1000,
};

interface MSPResponse {
  records: Array<{
    commodity?: string;
    crop?: string;
    crop_name?: string;
    variety?: string;
    msp?: string | number;
    minimum_support_price?: string | number;
    price?: string | number;
    market_price?: string | number;
    modal_price?: string | number;
    state?: string;
    state_name?: string;
    district?: string;
    district_name?: string;
    market?: string;
    market_name?: string;
    date?: string;
    arrival_date?: string;
    season?: string;
    year?: string;
    unit?: string;
    source?: string;
    // OGD specific fields
    procurement_quantity?: number;
    sl_no?: string;
    data_type?: string;
    crops?: string; // OGD uses 'crops' field
  }>;
  count: number;
  success: boolean;
}

type MspRecord = MSPResponse["records"][number];

function toNum(x: unknown): number {
  if (x === null || x === undefined) return 0;
  const s = String(x).replace(/,/g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

class MSPService {
  private static instance: MSPService;
  private memoryCache: Map<string, { data: any[], timestamp: number }> = new Map();
  static getInstance(): MSPService {
    if (!MSPService.instance) {
      MSPService.instance = new MSPService();
    }
    return MSPService.instance;
  }

  // ---- Connectivity checks (add OGD ping) ----
  async testGovernmentAPIConnectivity(): Promise<{ status: string; details: any[] }> {
    const results: any[] = [];
    const tryPing = async (name: string, url: string) => {
      try {
        const res = await axios.get(url, {
          timeout: 5000,
          headers: { "User-Agent": "Mozilla/5.0" },
        });
        results.push({
          api: name,
          status: res.status === 200 ? "ONLINE" : "ERROR",
          url,
          responseSize: typeof res.data === "string" ? res.data.length : 0,
        });
      } catch (e: any) {
        results.push({ api: name, status: "OFFLINE", url, error: e.message });
      }
    };

    // OGD base ping (unauthenticated)
    await tryPing("OGD", OGD_BASE);

    // AgMarkNet homepage ping (HTML)
    await tryPing("AgMarkNet", GOVERNMENT_API_CONFIG.AGMARKNET.BASE_URL);

    // eNAM homepage ping (HTML)
    await tryPing("eNAM", GOVERNMENT_API_CONFIG.ENAM.BASE_URL);

    const onlineCount = results.filter((r) => r.status === "ONLINE").length;
    const status = onlineCount > 0 ? "PARTIAL_ONLINE" : "ALL_OFFLINE";
    return { status, details: results };
  }

  // ---- Fetch REAL MSP Prices from Government API ----
  private async fetchRealMSPPrices(): Promise<Record<string, any>> {
    console.log(`💰 Fetching REAL MSP prices from Government API...`);
    console.log(`🎯 MSP Price Resource ID: ${OGD_MSP_PRICE_RESOURCE_ID}`);
    
    try {
      const mspData = await ogdFetchAll<any>(OGD_MSP_PRICE_RESOURCE_ID, {
        pageSize: 50, // Get all MSP records
        maxPages: 1,   // Should be enough for MSP price dataset
      });
      
      console.log(`✅ Successfully fetched ${mspData.length} MSP price records`);
      
      const mspPrices: Record<string, any> = {};
      
      for (const record of mspData) {
        if (!record.commodity) continue;
        
        const cropName = record.commodity.toLowerCase();
        
        // Get the most recent MSP price (2023-24 is latest available)
        const latestPrice = record._rs__per_quintal____2023_24 ||
                           record.minimum_support_prices__rs__per_quintal____2022_23 || 
                           record.minimum_support_prices__rs__per_quintal____2021_22 ||
                           record.minimum_support_prices__rs__per_quintal____2020_21 ||
                           record.minimum_support_prices__rs__per_quintal____2019_20;
        
        if (latestPrice && latestPrice > 0) {
          mspPrices[cropName] = {
            price_2019_20: record.minimum_support_prices__rs__per_quintal____2019_20 || 0,
            price_2020_21: record.minimum_support_prices__rs__per_quintal____2020_21 || 0,
            price_2021_22: record.minimum_support_prices__rs__per_quintal____2021_22 || 0,
            price_2022_23: record.minimum_support_prices__rs__per_quintal____2022_23 || 0,
            price_2023_24: record._rs__per_quintal____2023_24 || 0,
            latest_price: latestPrice,
            commodity: record.commodity || record._commodity
          };
          
          console.log(`💰 ${record.commodity || record._commodity}: ₹${latestPrice}/quintal (2023-24)`);
        }
      }
      
      console.log(`📊 Processed ${Object.keys(mspPrices).length} crops with MSP prices`);
      return mspPrices;
      
    } catch (error: any) {
      console.error(`❌ Failed to fetch real MSP prices:`, error.message);
      
      // Fallback to basic prices if API fails
      console.log(`🔄 Using fallback MSP prices...`);
      return {
        'wheat': { latest_price: 2125, commodity: 'WHEAT' },
        'barley': { latest_price: 1735, commodity: 'BARLEY' },
        'gram': { latest_price: 5335, commodity: 'GRAM' },
        'masur (lentil)': { latest_price: 6000, commodity: 'MASUR (LENTIL)' },
        'rapeseed & mustard': { latest_price: 5450, commodity: 'RAPESEED & MUSTARD' },
        'safflower': { latest_price: 5650, commodity: 'SAFFLOWER' }
      };
    }
  }

  // ---- NEW: Direct 2023-24 MSP Prices from OGD ----
  private async fetchFromOGDMSPPrices(crop?: string): Promise<MspRecord[]> {
    console.log(`🆕 Fetching from OGD MSP Prices 2023-24 API...`);
    console.log(`🎯 MSP Price Resource ID: ${OGD_MSP_PRICE_RESOURCE_ID}`);
    
    if (!OGD_MSP_PRICE_RESOURCE_ID) {
      console.warn("❌ OGD_MSP_PRICE_RESOURCE_ID not set; skipping OGD MSP Prices fetch.");
      return [];
    }

    // ALWAYS fetch all MSP data (no filters) - API filtering doesn't work reliably
    console.log(`� Fetching all MSP data for client-side filtering...`);

    try {
      // Fetch all MSP records without filters (more reliable)
      const rows = await ogdFetchAll<any>(OGD_MSP_PRICE_RESOURCE_ID, {
        pageSize: 30,
        maxPages: 1,
      });
      
      console.log(`✅ Successfully fetched ${rows.length} MSP records for 2023-24`);
      if (rows.length > 0) {
        console.log(`📄 Sample MSP record:`, JSON.stringify(rows[0], null, 2));
      }

      // Map the API data with correct field names for 2023-24 MSP prices
      const mappedData = rows.map((record: any) => ({
        crop: record._commodity || record.commodity || 'Unknown',
        commodity: record._commodity || record.commodity || 'Unknown',
        crop_name: record._commodity || record.commodity || 'Unknown',
        variety: record._variety || record.variety || 'General',
        msp: parseFloat(record._rs__per_quintal____2023_24 || 0), // Ensure numeric conversion
        price: parseFloat(record._rs__per_quintal____2023_24 || 0),
        unit: 'per quintal',
        season: record._season || record.season || '2023-24',
        year: '2023-24',
        source: 'ogd_msp_2023_24',
        data_type: 'msp_prices'
      }));

      let validData = mappedData.filter(item => item.msp > 0);
      
      // Client-side filtering (since API filtering doesn't work reliably)
      if (crop && validData.length > 0) {
        const cropLower = crop.toLowerCase();
        console.log(`🔍 Filtering ${validData.length} records for crop: "${crop}"`);
        
        // Enhanced crop matching with multiple strategies
        const clientFiltered = validData.filter(item => {
          const itemCrop = (item.crop || item.commodity || '').toLowerCase();
          
          // Strategy 1: Exact match
          if (itemCrop === cropLower) return true;
          
          // Strategy 2: Contains match
          if (itemCrop.includes(cropLower) || cropLower.includes(itemCrop)) return true;
          
          // Strategy 3: Handle common variations
          const variations: Record<string, string[]> = {
            'jowar': ['jowar', 'sorghum'],
            'bajra': ['bajra', 'pearl millet'],
            'arhar': ['arhar', 'tur', 'pigeon pea'],
            'tur': ['tur', 'arhar', 'pigeon pea'],
            'mustard': ['mustard', 'rapeseed', 'rapeseed & mustard'],
            'rapeseed': ['rapeseed', 'mustard', 'rapeseed & mustard'],
            'soybean': ['soybean', 'soyabean', 'soyabeen'],
            'soyabean': ['soyabean', 'soybean', 'soyabeen'],
            'rice': ['rice', 'paddy'],
            'paddy': ['paddy', 'rice'],
            'groundnut': ['groundnut', 'peanut'],
            'sunflower': ['sunflower', 'sunflower seed'],
            'sesame': ['sesame', 'sesamum', 'til'],
            'sesamum': ['sesamum', 'sesame', 'til']
          };
          
          const searchVariations = variations[cropLower] || [cropLower];
          return searchVariations.some(variant => 
            itemCrop.includes(variant) || variant.includes(itemCrop)
          );
        });
        
        if (clientFiltered.length > 0) {
          validData = clientFiltered;
          console.log(`🎯 Client-side filtered to ${validData.length} records for crop: ${crop}`);
          console.log(`📋 Found crops: ${clientFiltered.map(v => v.crop).join(', ')}`);
        } else {
          console.log(`⚠️ No matches found for crop: ${crop}`);
          console.log(`📋 Available crops: ${validData.map(v => v.crop).slice(0, 10).join(', ')}...`);
        }
      }
      
      console.log(`💰 Found ${validData.length} crops with valid MSP prices for 2023-24`);
      
      return validData;
      
    } catch (error: any) {
      console.error(`❌ Failed to fetch 2023-24 MSP prices:`, error.message);
      return [];
    }
  }

  // ---- Primary: OGD MSP dataset (Real API Structure) ----
  private async fetchFromOGDMSP(crop?: string, state?: string, year?: string): Promise<MspRecord[]> {
    console.log(`🔄 Fetching from REAL OGD MSP API...`);
    console.log(`🎯 MSP Price Resource ID: ${OGD_MSP_PRICE_RESOURCE_ID}`);
    console.log(`🔑 API Key: ${GOVT_API_KEY ? 'SET' : 'NOT SET'}`);
    
    if (!OGD_MSP_PRICE_RESOURCE_ID) {
      console.warn("❌ OGD_MSP_PRICE_RESOURCE_ID not set; skipping OGD MSP fetch.");
      return [];
    }
    
    // Real OGD API uses "crops" field for filtering, not "crop"
    const filters: Record<string, string> = {};
    if (crop) {
      // Map common crop names to OGD crop names
      const cropMapping: Record<string, string> = {
        'bajra': 'Bajra',
        'rice': 'Rice',
        'wheat': 'Wheat', 
        'cotton': 'Cotton',
        'soybean': 'Soyabean',
        'soyabean': 'Soyabean',
        'gram': 'Gram',
        'barley': 'Barley',
        'mustard': 'Rapeseed/ Mustard',
        'rapeseed': 'Rapeseed/ Mustard',
        'jowar': 'Jowar',
        'maize': 'Maize',
        'arhar': 'Arhar (Tur)',
        'tur': 'Arhar (Tur)',
        'moong': 'Moong',
        'urad': 'Urad',
        'groundnut': 'Groundnut',
        'sunflower': 'Sunflower',
        'sesame': 'Sesamum',
        'sesamum': 'Sesamum'
      };
      
      const mappedCrop = cropMapping[crop.toLowerCase()] || crop;
      filters["crops"] = mappedCrop;
    }

    console.log(`🔍 Filters:`, filters);

    try {
      const rows = await ogdFetchAll<any>(OGD_MSP_PRICE_RESOURCE_ID, {
        pageSize: 25, // Get all crops data
        filters,
        maxPages: 2, // Should be enough for this dataset
      });
      
      console.log(`✅ Successfully fetched ${rows.length} records from OGD`);
      if (rows.length > 0) {
        console.log(`📄 Sample record:`, JSON.stringify(rows[0], null, 2));
      }
      
      // Transform OGD procurement data to MSP-like records
      const transformedRecords: MspRecord[] = [];
      const mspPrices = await this.fetchRealMSPPrices();
      
      for (const row of rows) {
        if (!row.crops || row.sl__no === 'Total') continue;
        
        // Get MSP price for this crop
        const cropName = row.crops.toLowerCase();
        let mspPrice = 0;
        
        // Enhanced crop name mapping for real MSP prices from government API
        if (cropName.includes('moong')) {
          mspPrice = mspPrices['moong']?.latest_price || 0;
        } else if (cropName.includes('urad')) {
          mspPrice = mspPrices['urad']?.latest_price || 0;
        } else if (cropName.includes('arhar') || cropName.includes('tur')) {
          mspPrice = mspPrices['arhar (tur)']?.latest_price || mspPrices['arhar']?.latest_price || 0;
        } else if (cropName.includes('gram')) {
          mspPrice = mspPrices['gram']?.latest_price || 0;
        } else if (cropName.includes('wheat')) {
          mspPrice = mspPrices['wheat']?.latest_price || 0;
        } else if (cropName.includes('rice')) {
          mspPrice = mspPrices['paddy (common)']?.latest_price || mspPrices['rice']?.latest_price || 0;
        } else if (cropName.includes('bajra')) {
          mspPrice = mspPrices['bajra']?.latest_price || 0;
        } else if (cropName.includes('jowar')) {
          mspPrice = mspPrices['jowar']?.latest_price || 0;
        } else if (cropName.includes('maize')) {
          mspPrice = mspPrices['maize']?.latest_price || 0;
        } else if (cropName.includes('cotton')) {
          mspPrice = mspPrices['cotton']?.latest_price || 0;
        } else if (cropName.includes('soyabean')) {
          mspPrice = mspPrices['soyabean']?.latest_price || 0;
        } else if (cropName.includes('groundnut')) {
          mspPrice = mspPrices['groundnut']?.latest_price || 0;
        } else if (cropName.includes('sunflower')) {
          mspPrice = mspPrices['sunflower seed']?.latest_price || mspPrices['sunflower']?.latest_price || 0;
        } else if (cropName.includes('sesame')) {
          mspPrice = mspPrices['sesamum']?.latest_price || 0;
        } else if (cropName.includes('mustard') || cropName.includes('rapeseed')) {
          mspPrice = mspPrices['rapeseed & mustard']?.latest_price || mspPrices['mustard']?.latest_price || 0;
        } else if (cropName.includes('barley')) {
          mspPrice = mspPrices['barley']?.latest_price || 0;
        } else if (cropName.includes('masur') || cropName.includes('lentil')) {
          mspPrice = mspPrices['masur (lentil)']?.latest_price || mspPrices['masur']?.latest_price || 0;
        } else if (cropName.includes('safflower')) {
          mspPrice = mspPrices['safflower']?.latest_price || 0;
        } else if (cropName.includes('copra')) {
          mspPrice = mspPrices['copra']?.latest_price || 0;
        } else if (cropName.includes('jute')) {
          mspPrice = mspPrices['jute']?.latest_price || 0;
        }
        else {
          // Fallback: try direct key lookup
          const cleanKey = cropName.replace(/[^a-z]/g, '');
          mspPrice = mspPrices[cleanKey] || 0;
        }
        
        // Calculate estimated market price (typically 5-15% above MSP)
        const marketPrice = mspPrice > 0 ? Math.round(mspPrice * 1.08) : 0;
        
        // Create records for each year that has data
        const years = ['2018_19', '2019_20', '2020_21', '2021_22', '2022_23', '2023_24'];
        
        for (const yearKey of years) {
          const procurementQty = row[`_${yearKey}`];
          if (procurementQty && procurementQty !== "0" && parseFloat(procurementQty) > 0) {
            transformedRecords.push({
              crop: row.crops,
              commodity: row.crops,
              crop_name: row.crops,
              msp: mspPrice, // Real MSP price in ₹/quintal
              price: marketPrice, // Estimated market price
              procurement_quantity: parseFloat(procurementQty),
              year: yearKey.replace('_', '-'), // 2018_19 -> 2018-19
              sl_no: row.sl__no,
              source: "ogd_msp",
              unit: "quintal", // Changed to standard quintal for MSP prices
              data_type: "msp_with_procurement"
            });
          }
        }
      }
      
      console.log(`📊 Transformed ${transformedRecords.length} procurement records`);
      return transformedRecords;
      
    } catch (error: any) {
      console.error(`❌ OGD MSP fetch error:`, error.message);
      console.error(`📍 Full error:`, error);
      return [];
    }
  }

  // ---- Optional: AgMarkNet scraping (fragile) ----
  private async fetchFromAgMarkNet(crop?: string, state?: string): Promise<any[]> {
    try {
      // NOTE: Real WebForms posts require __VIEWSTATE/__EVENTVALIDATION and cookie/session handling.
      // This simple POST may fail or return placeholders; keep only as best‑effort fallback.
      const searchParams = new URLSearchParams();
      searchParams.append("Tx_Commodity", crop || "");
      searchParams.append("Tx_State", state || "");
      searchParams.append("Tx_District", "Select District");
      searchParams.append("Tx_Market", "Select Market");
      const from = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
      const to = new Date().toISOString().split("T")[0];
      searchParams.append("DateFrom", from);
      searchParams.append("DateTo", to);
      searchParams.append("Fr_Date", from);
      searchParams.append("To_Date", to);

      const response = await axios.post(
        `${GOVERNMENT_API_CONFIG.AGMARKNET.BASE_URL}${GOVERNMENT_API_CONFIG.AGMARKNET.ENDPOINTS.SEARCH_COMMODITY}`,
        searchParams,
        {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent": "Mozilla/5.0",
            Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          },
          timeout: GOVERNMENT_API_CONFIG.TIMEOUT,
        }
      );

      if (response.data && typeof response.data === "string") {
        return this.parseAgMarkNetHTML(response.data);
      }
      return [];
    } catch (error: any) {
      console.warn("AgMarkNet fetch error:", error.message);
      return [];
    }
  }

  private parseAgMarkNetHTML(html: string): any[] {
    try {
      const records: any[] = [];
      const rowRe = /<tr[^>]*>(.*?)<\/tr>/gis;
      const cellRe = /<td[^>]*>(.*?)<\/td>/gis;
      let m: RegExpExecArray | null;
      while ((m = rowRe.exec(html)) !== null) {
        const row = m[1];
        const cells: string[] = [];
        let c: RegExpExecArray | null;
        while ((c = cellRe.exec(row)) !== null) {
          cells.push(c[1].replace(/<[^>]*>/g, "").trim());
        }
        if (cells.length >= 8) {
          records.push({
            commodity: cells[0] || "",
            variety: cells[1] || "",
            state: cells[2] || "",
            district: cells[3] || "",
            market: cells[4] || "",
            min_price: toNum(cells[5]),
            max_price: toNum(cells[6]),
            modal_price: toNum(cells[7]),
            date: new Date().toISOString().slice(0, 10),
            source: "agmarknet",
          });
        }
      }
      return records;
    } catch (e) {
      console.warn("AgMarkNet parse error:", e);
      return [];
    }
  }

  // ---- Optional: eNAM fetch (may return HTML or blocked) ----
  private async fetchFromENAM(crop?: string, state?: string): Promise<any[]> {
    try {
      const params: any = {
        commodity: crop || "",
        state: state || "",
        date: new Date().toISOString().split("T")[0],
      };
      const res = await axios.get(
        `${GOVERNMENT_API_CONFIG.ENAM.API_BASE}${GOVERNMENT_API_CONFIG.ENAM.ENDPOINTS.PRICES}`,
        {
          params,
          headers: { Accept: "application/json", "User-Agent": "FarmSync-App" },
          timeout: GOVERNMENT_API_CONFIG.TIMEOUT,
        }
      );
      if (res.data && Array.isArray(res.data)) {
        return res.data.map((r: any) => ({ ...r, source: "enam" }));
      }
      return [];
    } catch (e: any) {
      console.warn("eNAM fetch error:", e.message);
      return [];
    }
  }

  // ---- Comprehensive (prefer OGD first) ----
  async fetchComprehensiveMSPData(crop?: string, state?: string): Promise<any[]> {
    const out: any[] = [];

    // ONLY fetch OGD MSP Prices 2023-24 (fastest and most reliable)
    try {
      const ogdMSP = await this.fetchFromOGDMSPPrices(crop);
      if (ogdMSP.length) {
        out.push(...ogdMSP);
        console.log(`✅ Added ${ogdMSP.length} records from OGD MSP Prices 2023-24`);
        return out; // Return immediately if we have MSP data
      }
    } catch (e: any) {
      console.warn("OGD MSP Prices 2023-24 fetch failed:", e.message);
    }

    // Skip slow APIs - only use fast MSP data
    console.log(`⚡ Using only OGD MSP 2023-24 data for better performance`);

    // Fallback: Only if MSP data completely fails, try one more source
    if (out.length === 0) {
      try {
        const ogd = await this.fetchFromOGDMSP(crop, state);
        if (ogd.length) out.push(...ogd);
      } catch (e: any) {
        console.warn("OGD MSP backup fetch failed:", e.message);
      }
    }

    // de‑dup
    return this.removeDuplicates(out);
  }

  private removeDuplicates(data: any[]): any[] {
    const seen = new Set<string>();
    return data.filter((r) => {
      const key = [
        (r.commodity || r.crop || r.crop_name || "").toString().toLowerCase(),
        (r.state || r.state_name || "").toString().toLowerCase(),
        (r.market || r.market_name || "").toString().toLowerCase(),
        (r.variety || "").toString().toLowerCase(),
        (r.date || r.arrival_date || "").toString().slice(0, 10),
        (r.season || "").toString().toLowerCase(),
      ].join("|");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  processMSPData(rawData: any[]): any[] {
    return rawData.map((item) => ({
      cropName: (item.commodity || item.crop_name || item.crop || item.crops || "").toString().toLowerCase(),
      variety: item.variety || "",
      mspPrice: toNum(item.msp ?? item.minimum_support_price ?? item.price ?? 0),
      marketPrice: toNum(item.market_price ?? item.modal_price ?? item.price ?? 0),
      state: item.state || item.state_name || "All India", // OGD data is national level
      district: item.district || item.district_name || "",
      market: item.market || item.market_name || item.mandi || "",
      date: new Date(item.date || item.arrival_date || Date.now()),
      unit: item.unit || "quintal",
      season: item.season || "",
      source: item.source || "government",
      // OGD specific data
      procurementQuantity: item.procurement_quantity || 0,
      year: item.year || "",
      dataType: item.data_type || "",
    }));
  }

  async fetchMSPFromGovAPI(crop?: string, state?: string): Promise<any[]> {
    const connectivity = await this.testGovernmentAPIConnectivity();
    if (connectivity.status === "ALL_OFFLINE") {
      console.log("All government endpoints appear offline; cannot fetch.");
      return [];
    }
    return await this.fetchComprehensiveMSPData(crop, state);
  }

  async getMSPData(crop?: string, state?: string, season?: string): Promise<any[]> {
    const cacheKey = `msp_comprehensive:${crop || "all"}:${state || "all"}:${season || "all"}`;
    console.log(`🔑 Cache key: ${cacheKey}`);
    
    try {
      // TEMPORARILY SKIP CACHE for debugging - force fresh data
      console.log(`🚫 Skipping cache for debugging - forcing fresh fetch`);
      
      // Clear old cache entries
      this.memoryCache.delete(cacheKey);
      await redisClient.del(cacheKey);

      // // Check memory cache first (fastest)
      // const memCache = this.memoryCache.get(cacheKey);
      // if (memCache && (Date.now() - memCache.timestamp) < 300000) { // 5 minutes
      //   console.log(`⚡ Found in-memory cache for: ${cacheKey}`);
      //   return memCache.data;
      // }

      // // Check Redis cache 
      // const cached = await redisClient.get(cacheKey);
      // if (cached) {
      //   console.log(`📦 Found Redis cached data for key: ${cacheKey}`);
      //   const data = JSON.parse(cached);
      //   this.memoryCache.set(cacheKey, { data, timestamp: Date.now() });
      //   return data;
      // }

      console.log(`🔍 Fetching fresh data for crop: ${crop}`);
      const raw = await this.fetchComprehensiveMSPData(crop, state);
      console.log(`📊 Raw data fetched: ${raw.length} records`);
      
      if (raw.length === 0) {
        console.log(`❌ No raw data received from API - check government API status`);
        return [];
      }
      
      const processed = this.processMSPData(raw);
      console.log(`⚙️ Processed data: ${processed.length} records`);

      let finalData = processed;
      if (season) {
        const beforeFilter = finalData.length;
        finalData = processed.filter(
          (x) => x.season && x.season.toLowerCase().includes(season.toLowerCase())
        );
        console.log(`🗓️ Season filter: ${beforeFilter} -> ${finalData.length} records`);
      }

      console.log(`✅ Final data to return: ${finalData.length} records`);
      if (finalData.length > 0) {
        console.log(`📄 Sample final record:`, finalData[0]);
      }

      // Cache for 2 hours for better performance (MSP data doesn't change frequently)
      await redisClient.setEx(cacheKey, 7200, JSON.stringify(finalData));
      
      // Also cache in memory for super fast access
      this.memoryCache.set(cacheKey, { data: finalData, timestamp: Date.now() });
      
      return finalData;
    } catch (e) {
      console.error("getMSPData error:", e);
      return [];
    }
  }

  async getBulkMSPData(): Promise<any[]> {
    const bulkCacheKey = "msp_bulk_all_data";
    const cached = await redisClient.get(bulkCacheKey);
    if (cached) return JSON.parse(cached);

    const raw = await this.fetchComprehensiveMSPData();
    const processed = this.processMSPData(raw);
    await redisClient.setEx(bulkCacheKey, 21600, JSON.stringify(processed));
    return processed;
  }

  async updateMSPDatabase(): Promise<{ updated: number; errors: string[] }> {
    const raw = await this.fetchMSPFromGovAPI();
    const processed = this.processMSPData(raw);
    let updated = 0;
    const errors: string[] = [];

    for (const item of processed) {
      try {
        await MSPData.findOneAndUpdate(
          {
            cropName: item.cropName,
            state: item.state,
            market: item.market,
            date: {
              $gte: new Date(new Date().setHours(0, 0, 0, 0)),
              $lt: new Date(new Date().setHours(23, 59, 59, 999)),
            },
          },
          item,
          { upsert: true, new: true }
        );
        updated++;
      } catch (e: any) {
        errors.push(`Failed to update ${item.cropName} in ${item.state}: ${e.message}`);
      }
    }

    // Clear caches
    const keys = await redisClient.keys("msp:*");
    if (keys.length) await redisClient.del(keys);

    return { updated, errors };
  }
}

export default MSPService;
