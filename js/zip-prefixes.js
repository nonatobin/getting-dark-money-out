/**
 * Deterministic offline jurisdiction parser for all 50 US states, District of Columbia, and Puerto Rico.
 * Maps 5-digit ZIP codes, state/territory names, postal abbreviations, and Census FIPS codes
 * with zero network calls and zero console errors.
 */
(function (global) {
  "use strict";

  const FIPS_TO_CODE = {
    "01": "AL", "02": "AK", "04": "AZ", "05": "AR", "06": "CA", "08": "CO", "09": "CT",
    "10": "DE", "11": "DC", "12": "FL", "13": "GA", "15": "HI", "16": "ID", "17": "IL",
    "18": "IN", "19": "IA", "20": "KS", "21": "KY", "22": "LA", "23": "ME", "24": "MD",
    "25": "MA", "26": "MI", "27": "MN", "28": "MS", "29": "MO", "30": "MT", "31": "NE",
    "32": "NV", "33": "NH", "34": "NJ", "35": "NM", "36": "NY", "37": "NC", "38": "ND",
    "39": "OH", "40": "OK", "41": "OR", "42": "PA", "44": "RI", "45": "SC", "46": "SD",
    "47": "TN", "48": "TX", "49": "UT", "50": "VT", "51": "VA", "53": "WA", "54": "WV",
    "55": "WI", "56": "WY", "72": "PR"
  };

  const NAME_TO_CODE = {
    "alabama": "AL", "alaska": "AK", "arizona": "AZ", "arkansas": "AR", "california": "CA",
    "colorado": "CO", "connecticut": "CT", "delaware": "DE", "district of columbia": "DC",
    "d.c.": "DC", "d.c": "DC", "washington dc": "DC", "washington d.c.": "DC", "washington d.c": "DC",
    "washington, dc": "DC", "washington, d.c.": "DC", "washington, d.c": "DC",
    "florida": "FL", "georgia": "GA", "hawaii": "HI", "idaho": "ID", "illinois": "IL",
    "indiana": "IN", "iowa": "IA", "kansas": "KS", "kentucky": "KY", "louisiana": "LA",
    "maine": "ME", "maryland": "MD", "massachusetts": "MA", "michigan": "MI", "minnesota": "MN",
    "mississippi": "MS", "missouri": "MO", "montana": "MT", "nebraska": "NE", "nevada": "NV",
    "new hampshire": "NH", "new jersey": "NJ", "new mexico": "NM", "new york": "NY",
    "north carolina": "NC", "north dakota": "ND", "ohio": "OH", "oklahoma": "OK", "oregon": "OR",
    "pennsylvania": "PA", "puerto rico": "PR", "rhode island": "RI", "south carolina": "SC",
    "south dakota": "SD", "tennessee": "TN", "texas": "TX", "utah": "UT", "vermont": "VT",
    "virginia": "VA", "washington": "WA", "west virginia": "WV", "wisconsin": "WI", "wyoming": "WY"
  };

  const VALID_CODES = new Set(Object.values(FIPS_TO_CODE));

  // Explicit single-ZIP USPS exceptions that cross range boundaries
  const ZIP_EXCEPTIONS = {
    6390: "NY" // Fishers Island, NY
  };

  // Inclusive [minZip, maxZip, stateCode] ranges covering all 50 states, DC, and Puerto Rico
  const ZIP_RANGES = [
    [501, 599, "NY"],
    [600, 799, "PR"],
    [900, 999, "PR"],
    [1000, 2799, "MA"],
    [2800, 2999, "RI"],
    [3000, 3899, "NH"],
    [3900, 4999, "ME"],
    [5000, 5499, "VT"],
    [5500, 5599, "MA"],
    [5600, 5999, "VT"],
    [6000, 6999, "CT"],
    [7000, 8999, "NJ"],
    [10000, 14999, "NY"],
    [15000, 19699, "PA"],
    [19700, 19999, "DE"],
    [20000, 20099, "DC"],
    [20100, 20199, "VA"],
    [20200, 20599, "DC"],
    [20600, 21999, "MD"],
    [22000, 24699, "VA"],
    [24700, 26899, "WV"],
    [27000, 28999, "NC"],
    [29000, 29999, "SC"],
    [30000, 31999, "GA"],
    [32000, 33999, "FL"],
    // 34000-34099 reserved for overseas military APO/FPO/DPO AA (not Florida)
    [34100, 34999, "FL"],
    [35000, 36999, "AL"],
    [37000, 38599, "TN"],
    [38600, 39799, "MS"],
    [39800, 39999, "GA"],
    [40000, 42799, "KY"],
    [43000, 45999, "OH"],
    [46000, 47999, "IN"],
    [48000, 49999, "MI"],
    [50000, 52899, "IA"],
    [53000, 54999, "WI"],
    [55000, 56799, "MN"],
    [56900, 56999, "DC"],
    [57000, 57799, "SD"],
    [58000, 58899, "ND"],
    [59000, 59999, "MT"],
    [60000, 62999, "IL"],
    [63000, 65899, "MO"],
    [66000, 67999, "KS"],
    [68000, 69399, "NE"],
    [70000, 71499, "LA"],
    [71600, 72999, "AR"],
    [73000, 73199, "OK"],
    [73300, 73399, "TX"],
    [73400, 74999, "OK"],
    [75000, 79999, "TX"],
    [80000, 81699, "CO"],
    [82000, 83199, "WY"],
    [83200, 83899, "ID"],
    [84000, 84799, "UT"],
    [85000, 86599, "AZ"],
    [87000, 88499, "NM"],
    [88500, 88599, "TX"],
    [88900, 89899, "NV"],
    [90000, 96199, "CA"],
    [96700, 96798, "HI"],
    [96800, 96899, "HI"],
    [97000, 97999, "OR"],
    [98000, 99499, "WA"],
    [99500, 99999, "AK"]
  ];

  const STREET_TYPE_ALT =
    "st|street|ave|avenue|rd|road|blvd|boulevard|dr|drive|ln|lane|ct|court|pl|place|way|pkwy|parkway|cir|circle|trl|trail|hwy|highway|ter|terrace|sq|square|loop|pike|path|walk|xing|crossing";

  const STREET_TYPE_BEFORE_SUFFIX_RE = new RegExp(
    "\\b(?:" + STREET_TYPE_ALT + ")\\s+[A-Za-z]{2}$",
    "i"
  );

  // 2-letter US postal codes that collide with common street suffixes when standing as 2-token strings (e.g. "Main Ct", "Main Al")
  const AMBIGUOUS_STREET_SUFFIX_CODES = new Set(["CT", "AL", "LA", "WY"]);

  const TRAILING_KEYWORD_UNIT_RE =
    /(?:^|,\s*|\s+)(?:apt\.?|apartment|suite|ste\.?|unit|bldg\.?|building|floor|rm\.?|room|lot|p\.?\s*o\.?\s*box|box)(?:\s+#?\s*|\s*#\s*)[A-Za-z0-9-]+(?:\s+[A-Za-z])?$/i;

  const TRAILING_FL_UNIT_RE =
    /(?:^|,\s*|\s+)(fl\.?)(\s+#?\s*|\s*#\s*)([A-Za-z0-9-]+(?:\s+[A-Za-z])?)$/i;

  const TRAILING_BARE_HASH_RE =
    /(?:^|,\s*|\s+)#\s*[A-Za-z0-9-]+(?:\s+[A-Za-z])?$/i;

  const UNIT_MARKER_BEFORE_ZIP_RE =
    /(?:^|[\s,])(?:(?:apt\.?|apartment|suite|ste\.?|unit|bldg\.?|building|floor|rm\.?|room|lot|p\.?\s*o\.?\s*box|box)(?:\s*#)?|#)\s*$/i;

  const NO_COMMA_STREET_SPLIT_RE = new RegExp(
    "^\\d+[A-Za-z0-9-]*\\s+.+?\\b(?:" + STREET_TYPE_ALT + ")\\b\\.?(?:\\s+(?:N|S|E|W|NE|NW|SE|SW)\\.?)?\\s+(.+)$",
    "i"
  );

  const PURE_STATE_NAMES_SORTED = Object.keys(NAME_TO_CODE)
    .filter((k) => !k.startsWith("washington") && k !== "d.c." && k !== "d.c")
    .sort((a, b) => b.length - a.length);

  function zipToStateCode(zipStr) {
    if (!zipStr) return null;
    const match = String(zipStr).match(/\b(\d{5})(?:-\d{4})?\b/);
    if (!match) return null;
    const n = parseInt(match[1], 10);
    if (Object.prototype.hasOwnProperty.call(ZIP_EXCEPTIONS, n)) {
      return ZIP_EXCEPTIONS[n];
    }
    for (let i = 0; i < ZIP_RANGES.length; i++) {
      if (n >= ZIP_RANGES[i][0] && n <= ZIP_RANGES[i][1]) {
        return ZIP_RANGES[i][2];
      }
    }
    return null;
  }

  function normalizeStateCode(input) {
    if (!input) return null;
    const trimmed = String(input).trim();
    const upper = trimmed.toUpperCase();
    if (VALID_CODES.has(upper)) return upper;
    if (upper.startsWith("US-")) {
      const sub = upper.slice(3);
      if (VALID_CODES.has(sub)) return sub;
    }
    const lower = trimmed.toLowerCase().replace(/\s+/g, " ");
    if (Object.prototype.hasOwnProperty.call(NAME_TO_CODE, lower)) return NAME_TO_CODE[lower];
    return null;
  }

  function stripTrailingUnitSegments(str) {
    let cur = str;
    for (let i = 0; i < 6; i++) {
      const nextKeywordUnit = cur.replace(TRAILING_KEYWORD_UNIT_RE, "").replace(/[.,;:\s]+$/, "").trim();
      if (nextKeywordUnit !== cur) {
        cur = nextKeywordUnit;
        continue;
      }
      const flMatch = cur.match(TRAILING_FL_UNIT_RE);
      if (flMatch) {
        const flWord = flMatch[1];
        const flSep = flMatch[2];
        const flVal = flMatch[3];
        const isValidFloridaZip =
          flWord.toLowerCase() === "fl" &&
          !flSep.includes("#") &&
          /^\d{5}(?:-\d{4})?$/.test(flVal) &&
          zipToStateCode(flVal) === "FL";
        if (!isValidFloridaZip) {
          cur = cur.slice(0, flMatch.index).replace(/[.,;:\s]+$/, "").trim();
          continue;
        }
      }
      const nextBareHash = cur.replace(TRAILING_BARE_HASH_RE, "").replace(/[.,;:\s]+$/, "").trim();
      if (nextBareHash !== cur) {
        cur = nextBareHash;
        continue;
      }
      break;
    }
    return cur;
  }

  function parseCityStateSegment(seg, allowStandaloneSuffixCode) {
    const clean = String(seg || "").replace(/[.,;:\s]+$/, "").trim();
    if (!clean || /^\d/.test(clean) || (!allowStandaloneSuffixCode && STREET_TYPE_BEFORE_SUFFIX_RE.test(clean))) {
      return null;
    }

    // Exact 2-letter postal code (e.g. "NV")
    if (clean.length === 2 && VALID_CODES.has(clean.toUpperCase())) {
      return { code: clean.toUpperCase(), city: "" };
    }

    // "Washington DC" / "Washington D.C." / "D.C."
    const dcWithCity = clean.match(/^(.+?)\s+(?:d\.c\.?|dc)$/i);
    if (dcWithCity) {
      return { code: "DC", city: dcWithCity[1].replace(/[.,;:\s]+$/, "").trim() };
    }

    const lower = clean.toLowerCase().replace(/\s+/g, " ");
    if (Object.prototype.hasOwnProperty.call(NAME_TO_CODE, lower)) {
      return { code: NAME_TO_CODE[lower], city: "" };
    }

    // Trailing 2-letter postal code preceded by city words (e.g. "Henderson NV", "San Juan PR", "Kansas City MO")
    const trailingTwo = clean.match(/^(.+?)\s+([A-Za-z]{2})$/);
    if (trailingTwo) {
      const prefix = trailingTwo[1].replace(/[.,;:\s]+$/, "").trim();
      const cand = trailingTwo[2].toUpperCase();
      if (VALID_CODES.has(cand) && prefix && !/^\d/.test(prefix)) {
        const isTwoTokenAmbiguous = !/\s/.test(prefix) && AMBIGUOUS_STREET_SUFFIX_CODES.has(cand);
        if (!isTwoTokenAmbiguous || allowStandaloneSuffixCode) {
          return { code: cand, city: prefix };
        }
      }
    }

    // Trailing full state/territory name preceded by city words (e.g. "Henderson Nevada", "San Juan Puerto Rico")
    for (let i = 0; i < PURE_STATE_NAMES_SORTED.length; i++) {
      const name = PURE_STATE_NAMES_SORTED[i];
      if (lower.endsWith(" " + name)) {
        const prefix = clean.slice(0, clean.length - name.length).replace(/[.,;:\s]+$/, "").trim();
        if (prefix && !/^\d/.test(prefix)) {
          return { code: NAME_TO_CODE[name], city: prefix };
        }
      }
    }

    return null;
  }

  function parseAddressOffline(query) {
    const raw = String(query || "").trim();
    if (!raw) return { code: null, zip: null, isZipOnly: false, city: "" };

    const zipOnlyMatch = raw.match(/^\d{5}(?:-\d{4})?$/);
    if (zipOnlyMatch) {
      const zip5 = raw.slice(0, 5);
      return { code: zipToStateCode(zip5), zip: zip5, isZipOnly: true, city: "" };
    }

    // Strip trailing country suffix (", USA", ", United States", ", US") and trailing punctuation
    const withoutCountry = raw
      .replace(/(?:,\s*|\s+)(?:united\s+states(?:\s+of\s+america)?|u\.?\s*s\.?\s*a\.?|u\.?\s*s\.?)[.,;:\s]*$/i, "")
      .replace(/[.,;:\s]+$/, "")
      .trim();

    if (!withoutCountry) return { code: null, zip: null, isZipOnly: false, city: "" };

    const zipOnlyAfterStrip = withoutCountry.match(/^\d{5}(?:-\d{4})?$/);
    if (zipOnlyAfterStrip) {
      const zip5 = withoutCountry.slice(0, 5);
      return { code: zipToStateCode(zip5), zip: zip5, isZipOnly: true, city: "" };
    }

    // Strip trailing unit/apartment/box segments (e.g. ", Apt 10001", "PO Box 10001") before ZIP/state/city parsing
    const text = stripTrailingUnitSegments(withoutCountry);
    if (!text) return { code: null, zip: null, isZipOnly: false, city: "" };

    // 1. Match trailing 5-digit ZIP (never a leading 5-digit street house number or unit/box number)
    let zip5 = null;
    const trailingZipMatch = text.match(/[\s,](\d{5})(?:-\d{4})?$/);
    if (trailingZipMatch) {
      const beforeZip = text.slice(0, trailingZipMatch.index);
      const isFlUnitNotZip =
        /(?:^|[\s,])fl\.?\s*$/i.test(beforeZip) &&
        (!/(?:^|[\s,])fl\s*$/i.test(beforeZip) || zipToStateCode(trailingZipMatch[1]) !== "FL");
      if (!UNIT_MARKER_BEFORE_ZIP_RE.test(beforeZip) && !isFlUnitNotZip) {
        zip5 = trailingZipMatch[1];
      }
    } else {
      const postStateZip = text.match(/,\s*[A-Za-z]{2}\s+(\d{5})(?:-\d{4})?\b/);
      if (postStateZip) {
        zip5 = postStateZip[1];
      }
    }
    let code = zip5 ? zipToStateCode(zip5) : null;

    const textWithoutZip = zip5
      ? text.replace(/[\s,]\d{5}(?:-\d{4})?$/, "").replace(/[.,;:\s]+$/, "").trim()
      : text;

    let city = "";

    // 2. Check explicit 2-letter postal state code directly preceding a trailing 5-digit ZIP
    if (!code && zip5) {
      const stateBeforeZip = text.match(/(?:^|[\s,])([A-Za-z]{2})\s+\d{5}(?:-\d{4})?$/);
      if (stateBeforeZip) {
        const cand = stateBeforeZip[1].toUpperCase();
        if (VALID_CODES.has(cand)) code = cand;
      }
    }

    // 3. Parse comma-delimited or no-comma segments for state code and clean city name
    const commaParts = textWithoutZip.split(",").map((p) => p.trim()).filter(Boolean);

    if (commaParts.length >= 2) {
      const tailSeg = commaParts[commaParts.length - 1];
      const prevSeg = commaParts[commaParts.length - 2];

      // 3a. Exact trailing state token (e.g. "Las Vegas, NV" or "123 Main St, Las Vegas, Nevada")
      // Exclude "Washington DC" / "Washington D.C." here so Step 3b extracts city="Washington" + code="DC"
      const exactTailCode =
        !/^washington\s+d\.?c\.?$/i.test(tailSeg) ? normalizeStateCode(tailSeg) : null;
      if (exactTailCode && !/^\d/.test(tailSeg)) {
        if (!code) code = exactTailCode;
        if (commaParts.length >= 3) {
          city = prevSeg;
        } else if (!/\d/.test(prevSeg)) {
          city = prevSeg;
        }
      } else {
        // 3b. Single-comma or multi-comma trailing "City ST" / "City StateName" (e.g. "2450 Hampton Rd, Henderson NV")
        const parsedTail = parseCityStateSegment(tailSeg, true);
        if (parsedTail) {
          if (!code) code = parsedTail.code;
          if (parsedTail.city) city = parsedTail.city;
        } else {
          // 3c. Explicit two-part pair such as "Washington, D.C."
          const tailPair = (prevSeg + ", " + tailSeg).toLowerCase().replace(/\s+/g, " ");
          if (Object.prototype.hasOwnProperty.call(NAME_TO_CODE, tailPair)) {
            if (!code) code = NAME_TO_CODE[tailPair];
            if (!/\d/.test(prevSeg)) city = prevSeg;
          }
        }
      }
    } else if (commaParts.length === 1) {
      const only = commaParts[0];
      if (/^\d/.test(only)) {
        // No-comma full street address (e.g. "2450 Hampton Rd Henderson NV"):
        // Require a street type token followed by at least one city word before the state code/name.
        const streetSplit = only.match(NO_COMMA_STREET_SPLIT_RE);
        if (streetSplit) {
          const afterStreet = streetSplit[1].trim();
          const parsedAfter = parseCityStateSegment(afterStreet, true);
          if (parsedAfter && parsedAfter.city) {
            if (!code) code = parsedAfter.code;
            city = parsedAfter.city;
          }
        }
      } else {
        // Standalone state, "City ST" (e.g. "San Juan PR", "Las Vegas NV"), or "City StateName"
        // Blocks ambiguous standalone 2-token street suffixes like "Main Ct" or "Oak Al"
        const parsedOnly = parseCityStateSegment(only, false);
        if (parsedOnly) {
          if (!code) code = parsedOnly.code;
          if (parsedOnly.city) city = parsedOnly.city;
        }
      }
    }

    return { code, zip: zip5, isZipOnly: false, city };
  }

  function fipsToStateCode(fips) {
    if (fips == null) return null;
    const key = String(fips).padStart(2, "0");
    return Object.prototype.hasOwnProperty.call(FIPS_TO_CODE, key) ? FIPS_TO_CODE[key] : null;
  }

  global.DMOZipPrefixes = {
    FIPS_TO_CODE,
    VALID_CODES,
    zipToStateCode,
    normalizeStateCode,
    parseAddressOffline,
    fipsToStateCode
  };
})(window);
