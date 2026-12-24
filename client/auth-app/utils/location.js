const GEOCODE_URL = "https://maps.googleapis.com/maps/api/geocode/json";

function getComponent(components, type) {
  const match = components.find((c) => Array.isArray(c.types) && c.types.includes(type));
  return match ? match.long_name : "";
}

function isPlusCode(text = "") {
  return /^[23456789CFGHJMPQRVWX]{4,}\+[23456789CFGHJMPQRVWX]{2,}/i.test(text.trim());
}

/**
 * Extract street address, sector/locality, and city from a Google Geocoding result.
 * Respects backend validator limits (address <= 200, sector <= 100, city <= 100).
 */
export function parseGoogleAddressComponents(result) {
  const components = result?.address_components || [];
  const formattedAddress = result?.formatted_address || "";

  const premise = getComponent(components, "premise");
  const subpremise = getComponent(components, "subpremise");
  const streetNumber = getComponent(components, "street_number");
  const route = getComponent(components, "route");
  const plusCode = getComponent(components, "plus_code");

  const sub3 = getComponent(components, "sublocality_level_3");
  const sub2 = getComponent(components, "sublocality_level_2");
  const sub1 = getComponent(components, "sublocality_level_1");
  const sub = getComponent(components, "sublocality");
  const neighborhood = getComponent(components, "neighborhood");

  const locality = getComponent(components, "locality");
  const district = getComponent(components, "administrative_area_level_2");
  const state = getComponent(components, "administrative_area_level_1");

  const streetParts = [subpremise, premise, streetNumber, route].filter(Boolean);
  let streetAddress = streetParts.join(", ");

  if (!streetAddress && formattedAddress) {
    const firstPart = formattedAddress
      .split(",")
      .map((s) => s.trim())
      .find((part) => part && !isPlusCode(part) && part !== plusCode);
    streetAddress = firstPart || formattedAddress;
  }

  const sectorParts = [];
  for (const part of [sub3, sub2, sub1, sub, neighborhood]) {
    if (part && !sectorParts.includes(part)) {
      sectorParts.push(part);
    }
    if (sectorParts.length === 2) break;
  }
  const sector = sectorParts.join(", ");
  const city = locality || district || state || "";

  return {
    address: streetAddress.slice(0, 200),
    sector: sector.slice(0, 100),
    city: city.slice(0, 100),
    formattedAddress,
  };
}

/**
 * Request the user's current GPS coordinates via the browser Geolocation API.
 */
export function getBrowserCoordinates(options = {}) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Location access is not supported by your browser."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(
            new Error(
              "Location permission denied. Please allow location access in your browser or enter your address manually."
            )
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          reject(
            new Error(
              "Unable to determine your location right now. Please enter your address manually."
            )
          );
        } else if (err.code === err.TIMEOUT) {
          reject(
            new Error("Location request timed out. Please try again or enter your address manually.")
          );
        } else {
          reject(new Error("Could not fetch your current location."));
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
        ...options,
      }
    );
  });
}

/**
 * Reverse-geocode latitude/longitude using Google Maps Geocoding API.
 */
export async function reverseGeocode(lat, lng, apiKey) {
  const key = apiKey || process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
  if (!key) {
    throw new Error(
      "Google Maps API key is not configured (set REACT_APP_GOOGLE_MAPS_API_KEY in client/.env)."
    );
  }

  let res;
  try {
    res = await fetch(
      `${GEOCODE_URL}?latlng=${encodeURIComponent(lat)},${encodeURIComponent(lng)}&key=${encodeURIComponent(key)}`
    );
  } catch {
    throw new Error("Network error while looking up your address. Please try again.");
  }

  if (!res.ok) {
    throw new Error("Could not reach Google Maps to resolve your address.");
  }

  const data = await res.json();
  if (data.status === "ZERO_RESULTS") {
    throw new Error(
      `No address found for your current location (${lat.toFixed(4)}, ${lng.toFixed(4)}). Please enter it manually.`
    );
  }
  if (data.status !== "OK") {
    const detail = data.error_message ? ` (${data.error_message})` : "";
    throw new Error(`Google Maps error: ${data.status}${detail}`);
  }
  if (!Array.isArray(data.results) || data.results.length === 0) {
    throw new Error("No address found for your current location. Please enter it manually.");
  }

  return parseGoogleAddressComponents(data.results[0]);
}

/**
 * Convenience helper: get browser coordinates and reverse-geocode into address fields.
 */
export async function fetchCurrentLocationAddress({ apiKey } = {}) {
  const coords = await getBrowserCoordinates();
  const parsed = await reverseGeocode(coords.lat, coords.lng, apiKey);
  return {
    ...parsed,
    lat: coords.lat,
    lng: coords.lng,
  };
}
