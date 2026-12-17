/**
 * 4-Tier Native-CORS, Zero-Console-Error Civic Representative Lookup Engine
 * Supports all 50 US states, District of Columbia (DC), and Puerto Rico (PR).
 *
 * Tier 0: Instant deterministic local ZIP/state parser (0 ms, offline safe)
 * Tier 1: Esri ArcGIS World GeocodeServer (native CORS, HTTP 200 on all inputs, supports USA & PRI)
 *         with OpenStreetMap Nominatim secondary fallback
 * Tier 2: Official US Census Bureau TIGERweb Legislative MapServer (native CORS, layers 0,1,2:
 *         120th Congressional District, 2026 State Upper / DC Ward / PR Senate, 2026 State Lower / PR House)
 * Tier 3: Same-origin static roster JSON (data/rosters/{CODE}.json) matching exact legislators
 * Tier 4: Calm, instant resilient fallback when offline, timed out, ZIP-only, or vacant seat
 */
(function (global) {
  "use strict";

  const rosterCache = new Map();

  async function fetchJsonWithTimeout(url, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, {
        method: "GET",
        mode: "cors",
        headers: { "Accept": "application/json" },
        signal: controller.signal
      });
      if (!resp.ok) return null;
      return await resp.json();
    } catch (_err) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function loadRoster(code) {
    if (!code) return null;
    const upper = String(code).toUpperCase();
    if (rosterCache.has(upper)) return rosterCache.get(upper);
    try {
      const resp = await fetch("./data/rosters/" + upper + ".json");
      if (!resp.ok) return null;
      const data = await resp.json();
      rosterCache.set(upper, data);
      return data;
    } catch (_err) {
      return null;
    }
  }

  async function geocodeAddress(query) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return null;
    }
    const encoded = encodeURIComponent(query);

    const isNumericOnly = /^\d[\d\s-]*$/.test(query);
    const isZip5Format = /^\d{5}(?:-\d{4})?$/.test(query);
    if ((isNumericOnly || !/\p{L}/u.test(query)) && !isZip5Format) {
      return null;
    }

    // Tier 1 Primary: Esri ArcGIS World GeocodeServer (native CORS, supports USA & PRI, always HTTP 200)
    const arcgisUrl =
      "https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates" +
      "?SingleLine=" + encoded +
      "&countryCode=USA,PRI" +
      "&outFields=Match_addr,City,Region,RegionAbbr,Postal,Country,Addr_type" +
      "&maxLocations=1&f=json";

    const arcData = await fetchJsonWithTimeout(arcgisUrl, 4500);
    if (arcData && Array.isArray(arcData.candidates) && arcData.candidates.length > 0) {
      const top = arcData.candidates[0];
      if (
        top &&
        typeof top === "object" &&
        top.location &&
        typeof top.location === "object" &&
        Number.isFinite(top.location.x) &&
        Number.isFinite(top.location.y)
      ) {
        const attrs = top.attributes && typeof top.attributes === "object" ? top.attributes : {};
        const countryOk = attrs.Country === "USA" || attrs.Country === "PRI";
        const numericPoiReject =
          isNumericOnly && (attrs.Addr_type === "POI" || (typeof top.score === "number" && top.score < 85));
        const code =
          global.DMOZipPrefixes.normalizeStateCode(attrs.RegionAbbr) ||
          global.DMOZipPrefixes.normalizeStateCode(attrs.Region) ||
          (attrs.Country === "PRI" ? "PR" : null) ||
          global.DMOZipPrefixes.zipToStateCode(attrs.Postal);
        if (countryOk && !numericPoiReject && code && global.DMOZipPrefixes.VALID_CODES.has(code)) {
          return {
            provider: "arcgis",
            lon: top.location.x,
            lat: top.location.y,
            matchedAddress: attrs.Match_addr || top.address || query,
            city: attrs.City || "",
            stateCode: code,
            postal: attrs.Postal || "",
            addrType: attrs.Addr_type || ""
          };
        }
      }
    }

    // Tier 1 Secondary Fallback: OpenStreetMap Nominatim (native CORS, always HTTP 200)
    if (isNumericOnly && !isZip5Format) {
      return null;
    }
    const nomUrl =
      "https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=us,pr&limit=1&q=" +
      encoded;
    const nomData = await fetchJsonWithTimeout(nomUrl, 4500);
    if (Array.isArray(nomData) && nomData.length > 0) {
      const hit = nomData[0];
      if (hit && typeof hit === "object") {
        const addr = hit.address && typeof hit.address === "object" ? hit.address : {};
        const cc = String(addr.country_code || "").toLowerCase();
        const countryOk = !cc || cc === "us" || cc === "pr";
        const isoCode = addr["ISO3166-2-lvl4"] || "";
        const code =
          global.DMOZipPrefixes.normalizeStateCode(isoCode) ||
          global.DMOZipPrefixes.normalizeStateCode(addr.state) ||
          global.DMOZipPrefixes.zipToStateCode(addr.postcode);
        const lon = parseFloat(hit.lon);
        const lat = parseFloat(hit.lat);
        if (
          countryOk &&
          code &&
          global.DMOZipPrefixes.VALID_CODES.has(code) &&
          Number.isFinite(lon) &&
          Number.isFinite(lat)
        ) {
          return {
            provider: "nominatim",
            lon,
            lat,
            matchedAddress: hit.display_name || query,
            city: addr.city || addr.town || addr.village || addr.municipality || "",
            stateCode: code,
            postal: addr.postcode || "",
            addrType: hit.type || ""
          };
        }
      }
    }

    return null;
  }

  async function identifyTigerDistricts(lon, lat) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return null;
    }
    if (!Number.isFinite(lon) || !Number.isFinite(lat)) {
      return null;
    }
    const minX = (lon - 0.02).toFixed(6);
    const minY = (lat - 0.02).toFixed(6);
    const maxX = (lon + 0.02).toFixed(6);
    const maxY = (lat + 0.02).toFixed(6);
    const url =
      "https://tigerweb.geo.census.gov/arcgis/rest/services/TIGERweb/Legislative/MapServer/identify" +
      "?geometry=" + lon.toFixed(6) + "," + lat.toFixed(6) +
      "&geometryType=esriGeometryPoint&sr=4326" +
      "&layers=all:0,1,2&tolerance=1" +
      "&mapExtent=" + minX + "," + minY + "," + maxX + "," + maxY +
      "&imageDisplay=400,400,96&returnGeometry=false&f=json";

    const data = await fetchJsonWithTimeout(url, 5000);
    if (!data || !Array.isArray(data.results) || data.results.length === 0) {
      return null;
    }

    const out = {
      stateCode: null,
      congressional: null,
      upper: null,
      lower: null
    };

    for (const item of data.results) {
      if (!item || typeof item !== "object") continue;
      const attrs = item.attributes && typeof item.attributes === "object" ? item.attributes : {};
      const fips = attrs.STATE || attrs.STATEFP || null;
      if (!out.stateCode && fips) {
        out.stateCode = global.DMOZipPrefixes.fipsToStateCode(fips);
      }
      const base = (attrs.BASENAME || attrs.SLDU || attrs.SLDL || attrs.CD120 || attrs.NAME || "").toString().trim();
      const label = (attrs.NAME || base || "").toString().trim();
      if (item.layerId === 0) {
        out.congressional = { code: base, label };
      } else if (item.layerId === 1) {
        out.upper = { code: base, label };
      } else if (item.layerId === 2) {
        out.lower = { code: base, label };
      }
    }
    if (!out.stateCode && !out.congressional && !out.upper && !out.lower) {
      return null;
    }
    return out;
  }

  function normalizeDistrictToken(val) {
    if (!val) return "";
    let s = String(val).toLowerCase().trim();
    s = s.replace(/^0+(?=\d)/, "");
    s = s.replace(/\s+/g, " ");
    return s;
  }

  function districtMatches(memberDistrict, tigerDist) {
    if (!memberDistrict || !tigerDist) return false;
    const m = normalizeDistrictToken(memberDistrict);
    const tCode = normalizeDistrictToken(tigerDist.code);
    const tLabel = normalizeDistrictToken(tigerDist.label);
    if (!m) return false;
    if (m === tCode || m === tLabel) return true;

    // Strip common prefixes like "ward ", "district ", "senate district ", "assembly district "
    const stripPrefix = (x) =>
      x
        .replace(/^(state\s+)?(senate|house|assembly|representative|legislative|council)?\s*(district|ward)\s+/i, "")
        .replace(/^0+(?=\d)/, "")
        .trim();

    const mCore = stripPrefix(m);
    const tCore = stripPrefix(tCode || tLabel);
    if (mCore && tCore && mCore === tCore) return true;

    // Handle single-letter sub-district forms like "1A", "1B", "1C", "27C" matching parent district "1", "27"
    if (
      mCore &&
      tCore &&
      mCore.length === tCore.length + 1 &&
      mCore.startsWith(tCore) &&
      /^[a-z]$/.test(mCore.slice(-1))
    ) {
      return true;
    }
    return false;
  }

  function matchLegislatorsFromRoster(code, roster, districts) {
    if (!roster || !Array.isArray(roster.members) || !districts) {
      return [];
    }
    const members = roster.members;
    const matched = [];
    const seen = new Set();

    function addMember(m, matchNote) {
      const key = m.chamber + "|" + m.district + "|" + m.name;
      if (seen.has(key)) return;
      seen.add(key);
      matched.push(Object.assign({}, m, { matchNote }));
    }

    if (code === "DC") {
      // Match specific Ward Councilmember + At-Large / Chairman Councilmembers
      for (const m of members) {
        if (districts.upper && districtMatches(m.district, districts.upper)) {
          addMember(m, districts.upper.label || ("Ward " + districts.upper.code));
        }
      }
      for (const m of members) {
        if (/at-large|chairman/i.test(m.district)) {
          addMember(m, m.district);
        }
      }
      return matched;
    }

    if (code === "NE") {
      // Unicameral Senate
      for (const m of members) {
        if (districts.upper && districtMatches(m.district, districts.upper)) {
          addMember(m, districts.upper.label || ("District " + districts.upper.code));
        }
      }
      return matched;
    }

    // Standard bicameral states + Puerto Rico
    for (const m of members) {
      if (m.chamber === "upper" && districts.upper && districtMatches(m.district, districts.upper)) {
        addMember(m, districts.upper.label || ("Senate District " + districts.upper.code));
      }
    }
    for (const m of members) {
      if (m.chamber === "lower" && districts.lower && districtMatches(m.district, districts.lower)) {
        addMember(m, districts.lower.label || ("House/Assembly District " + districts.lower.code));
      }
    }

    // For Puerto Rico, if district members were matched (or even if only at-large exist), include a brief At-Large sample indicator
    if (code === "PR" && matched.length === 0) {
      for (const m of members) {
        if (/at-large/i.test(m.district) && matched.length < 4) {
          addMember(m, m.chamber === "upper" ? "Senate At-Large" : "House At-Large");
        }
      }
    }

    return matched;
  }

  /**
   * Main lookup entry point. Never throws; never logs console errors.
   */
  async function lookupAddress(rawInput) {
    const query = String(rawInput || "").trim();
    const offline = global.DMOZipPrefixes.parseAddressOffline(query);

    const result = {
      query,
      mode: "fallback", // "exact" | "zip_approx" | "offline_fallback" | "no_match"
      stateCode: offline.code,
      city: offline.city || "",
      matchedAddress: "",
      isZipOnly: offline.isZipOnly,
      districts: null,
      legislators: [],
      roster: null,
      statusMessage: ""
    };

    if (!query) {
      result.mode = "no_match";
      result.statusMessage = "Please enter a street address, 5-digit ZIP code, or choose your state below.";
      return result;
    }

    // Immediately reject unsupported or invalid 5-digit ZIP codes (e.g., 00000 or USVI 00801) without querying geocoders
    if (offline.isZipOnly && !offline.code) {
      result.mode = "no_match";
      result.statusTitle = "Could Not Match That Entry Automatically";
      result.statusMessage =
        "That 5-digit ZIP code is not a supported U.S. state, District of Columbia, or Puerto Rico ZIP code. Please double-check the ZIP code or choose your jurisdiction from the menu below.";
      return result;
    }

    // Reject 1-to-4-digit numeric typos or other non-ZIP numeric entries before calling geocoders
    if ((/^\d[\d\s-]*$/.test(query) || !/\p{L}/u.test(query)) && !offline.code) {
      result.mode = "no_match";
      result.statusTitle = "Could Not Match That Entry Automatically";
      result.statusMessage =
        "Please enter a full 5-digit U.S. state, District of Columbia, or Puerto Rico ZIP code, or a street address with city and state. You can also choose your jurisdiction from the menu below.";
      return result;
    }

    // Try live geocoding (Tier 1) + Census TIGERweb (Tier 2)
    try {
      const geo = await geocodeAddress(query);
      if (geo) {
        result.matchedAddress = geo.matchedAddress;
        if (geo.city) result.city = geo.city;
        if (geo.stateCode) result.stateCode = geo.stateCode;

        const districts = await identifyTigerDistricts(geo.lon, geo.lat);
        if (districts) {
          result.districts = districts;
          if (districts.stateCode) {
            result.stateCode = districts.stateCode;
          }
          const roster = await loadRoster(result.stateCode);
          result.roster = roster;
          result.legislators = matchLegislatorsFromRoster(result.stateCode, roster, districts);

          const looksZipOnly = offline.isZipOnly || geo.addrType === "Postal" || geo.addrType === "Locality";
          result.isZipOnly = looksZipOnly;

          if (looksZipOnly) {
            result.mode = "zip_approx";
            result.statusMessage =
              "ZIP codes and city centers can span more than one district. Below are likely districts near the center of your area. For your exact legislator, enter a full street address or confirm on your official legislature lookup site.";
          } else {
            result.mode = "exact";
            result.statusMessage =
              "Matched your legislative districts using official U.S. Census TIGERweb boundaries. Click any legislator below to fill their name directly into your personalized email and phone script.";
          }
          return result;
        }
      }
    } catch (_err) {
      // Never throw; fall through cleanly to Tier 4 offline fallback below
    }

    // Graceful resilient fallback (Tier 4): offline, timeout, or partial query
    if (result.stateCode) {
      result.roster = await loadRoster(result.stateCode);
      result.mode = "offline_fallback";
      result.statusMessage =
        "Live boundary lookup is unavailable right now (offline or timed out), so we immediately loaded your jurisdiction's legal citation, mapped draft bill, official lookup link, and public legislator directory below.";
      return result;
    }

    result.mode = "no_match";
    result.statusMessage =
      "We could not recognize a U.S. state, D.C., or Puerto Rico address from that entry. Try adding a 5-digit ZIP code or pick your jurisdiction directly from the selector below.";
    return result;
  }

  global.DMOCivicLookup = {
    lookupAddress,
    loadRoster
  };
})(window);
