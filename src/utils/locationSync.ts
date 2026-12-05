export interface DetectedLocation {
  location: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  streetHint?: string;
  source: 'gps' | 'ip' | 'server';
}

function buildLocationLabel(city: string, state: string, district?: string): string {
  const c = city.trim() || (district || '').trim();
  const s = state.trim();
  if (c && s && c.toLowerCase() !== s.toLowerCase()) return `${c}, ${s}`;
  return c || s;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 4500): Promise<T | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, { signal: controller.signal });
    if (!resp.ok) return null;
    return (await resp.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

async function reverseGeocodeCoords(lat: number, lon: number): Promise<DetectedLocation | null> {
  let detected: DetectedLocation | null = null;

  // 1) Try our backend reverse geocode (Nominatim + BigDataCloud fallback)
  const serverData = await fetchJsonWithTimeout<{
    ok?: boolean;
    source?: string;
    location?: string;
    city?: string;
    district?: string;
    state?: string;
    pincode?: string;
  }>(`/api/detect-location?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lon))}`, 5500);

  if (serverData?.location && serverData.source !== 'default-india') {
    detected = {
      location: serverData.location,
      city: serverData.city || '',
      district: serverData.district || serverData.city || '',
      state: serverData.state || '',
      pincode: serverData.pincode || '',
      source: 'gps',
    };
    if (detected.pincode) return detected;
  }

  // 2) Client-side reverse geocode via BigDataCloud (free, CORS-friendly, accurate for mobile GPS)
  const bdc = await fetchJsonWithTimeout<{
    city?: string;
    locality?: string;
    principalSubdivision?: string;
    postcode?: string;
    localityInfo?: {
      administrative?: Array<{ name?: string; adminLevel?: number }>;
    };
  }>(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
      String(lat)
    )}&longitude=${encodeURIComponent(String(lon))}&localityLanguage=en`,
    5000
  );

  if (bdc) {
    const city = bdc.city || bdc.locality || detected?.city || '';
    const state = bdc.principalSubdivision || detected?.state || '';
    const adminDistrict =
      bdc.localityInfo?.administrative?.find((a) => a.adminLevel === 5)?.name ||
      bdc.localityInfo?.administrative?.find((a) => a.adminLevel === 6)?.name ||
      detected?.district ||
      city;
    const label = buildLocationLabel(city, state, adminDistrict);
    if (label) {
      detected = {
        location: label,
        city: city || adminDistrict || '',
        district: adminDistrict || city || '',
        state,
        pincode: bdc.postcode || detected?.pincode || '',
        streetHint: bdc.locality && bdc.locality !== city ? bdc.locality : undefined,
        source: 'gps',
      };
      if (detected.pincode) return detected;
    }
  }

  // 3) Direct client Nominatim lookup if postcode is still missing
  const nom = await fetchJsonWithTimeout<{
    address?: {
      city?: string;
      town?: string;
      village?: string;
      suburb?: string;
      county?: string;
      state_district?: string;
      state?: string;
      postcode?: string;
    };
  }>(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      String(lat)
    )}&lon=${encodeURIComponent(String(lon))}&accept-language=en`,
    4500
  );

  if (nom?.address) {
    const a = nom.address;
    const city = a.city || a.town || a.village || a.suburb || a.county || detected?.city || '';
    const state = a.state || detected?.state || '';
    const district = a.state_district || a.county || detected?.district || city;
    const label = buildLocationLabel(city, state, district);
    if (label || detected) {
      return {
        location: label || detected?.location || '',
        city: city || detected?.city || '',
        district: district || detected?.district || '',
        state: state || detected?.state || '',
        pincode: a.postcode || detected?.pincode || '',
        streetHint: a.suburb || a.village || detected?.streetHint,
        source: 'gps',
      };
    }
  }

  return detected;
}

async function detectClientIpLocation(): Promise<DetectedLocation | null> {
  // Run directly from the user's browser so the geolocation provider sees the user's real device IP, not server datacenter IP
  const bdc = await fetchJsonWithTimeout<{
    city?: string;
    locality?: string;
    principalSubdivision?: string;
    postcode?: string;
    localityInfo?: {
      administrative?: Array<{ name?: string; adminLevel?: number }>;
    };
  }>('https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en', 4500);

  if (bdc) {
    const city = bdc.city || bdc.locality || '';
    const state = bdc.principalSubdivision || '';
    const adminDistrict =
      bdc.localityInfo?.administrative?.find((a) => a.adminLevel === 5)?.name || city;
    const label = buildLocationLabel(city, state, adminDistrict);
    if (label) {
      return {
        location: label,
        city: city || adminDistrict || '',
        district: adminDistrict || city || '',
        state,
        pincode: bdc.postcode || '',
        source: 'ip',
      };
    }
  }

  const ipwho = await fetchJsonWithTimeout<{
    success?: boolean;
    city?: string;
    region?: string;
    postal?: string;
  }>('https://ipwho.is/', 4000);

  if (ipwho && ipwho.success !== false && (ipwho.city || ipwho.region)) {
    const city = ipwho.city || '';
    const state = ipwho.region || '';
    const label = buildLocationLabel(city, state);
    if (label) {
      return {
        location: label,
        city,
        district: city,
        state,
        pincode: ipwho.postal || '',
        source: 'ip',
      };
    }
  }

  const ipapi = await fetchJsonWithTimeout<{
    city?: string;
    region?: string;
    postal?: string;
  }>('https://ipapi.co/json/', 4000);

  if (ipapi && (ipapi.city || ipapi.region)) {
    const city = ipapi.city || '';
    const state = ipapi.region || '';
    const label = buildLocationLabel(city, state);
    if (label) {
      return {
        location: label,
        city,
        district: city,
        state,
        pincode: ipapi.postal || '',
        source: 'ip',
      };
    }
  }

  const freeip = await fetchJsonWithTimeout<{
    cityName?: string;
    regionName?: string;
    zipCode?: string;
  }>('https://freeipapi.com/api/json', 4000);

  if (freeip && (freeip.cityName || freeip.regionName)) {
    const city = freeip.cityName || '';
    const state = freeip.regionName || '';
    const label = buildLocationLabel(city, state);
    if (label) {
      return {
        location: label,
        city,
        district: city,
        state,
        pincode: freeip.zipCode && freeip.zipCode !== '-' ? freeip.zipCode : '',
        source: 'ip',
      };
    }
  }

  return null;
}

export async function detectCurrentLocation(): Promise<DetectedLocation | null> {
  // 1) Try live browser GPS first (high accuracy when user permits location)
  if (typeof navigator !== 'undefined' && navigator.geolocation) {
    const coords = await new Promise<{ lat: number; lon: number } | null>((resolve) => {
      let settled = false;
      const safetyTimer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        resolve(null);
      }, 6200);

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(safetyTimer);
          resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        },
        () => {
          if (settled) return;
          settled = true;
          window.clearTimeout(safetyTimer);
          resolve(null);
        },
        { timeout: 5800, maximumAge: 60000, enableHighAccuracy: true }
      );
    });

    if (coords) {
      const gpsLocation = await reverseGeocodeCoords(coords.lat, coords.lon);
      if (gpsLocation) return gpsLocation;
    }
  }

  // 2) Try direct browser IP geolocation (reflects actual user city/state)
  const ipLocation = await detectClientIpLocation();
  if (ipLocation) return ipLocation;

  // 3) Fallback to backend IP geolocation (skipping fake static fallback unless server returns real IP geo)
  const serverFallback = await fetchJsonWithTimeout<{
    ok?: boolean;
    source?: string;
    location?: string;
    city?: string;
    district?: string;
    state?: string;
    pincode?: string;
  }>('/api/detect-location', 4500);

  if (serverFallback?.location && serverFallback.source !== 'default-india') {
    return {
      location: serverFallback.location,
      city: serverFallback.city || '',
      district: serverFallback.district || serverFallback.city || '',
      state: serverFallback.state || '',
      pincode: serverFallback.pincode || '',
      source: 'server',
    };
  }

  return null;
}
