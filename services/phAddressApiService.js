const PH_ADDRESS_BASE = "https://isaacdarcilla.github.io/philippine-addresses";

let regionCache = null;
let provinceCache = null;
let cityCache = null;
let barangayCache = null;

async function fetchJson(url) {
  const res = await fetch(url); // Node 18+ has global fetch
  if (!res.ok) throw new Error(`Failed to fetch ${url} (${res.status})`);
  return res.json();
}

exports.getAllRegions = async function () {
  if (!regionCache) regionCache = await fetchJson(`${PH_ADDRESS_BASE}/region.json`);
  return regionCache;
};

exports.getAllProvinces = async function () {
  if (!provinceCache) provinceCache = await fetchJson(`${PH_ADDRESS_BASE}/province.json`);
  return provinceCache;
};

exports.getAllCities = async function () {
  if (!cityCache) cityCache = await fetchJson(`${PH_ADDRESS_BASE}/city.json`);
  return cityCache;
};

exports.getAllBarangays = async function () {
  if (!barangayCache) barangayCache = await fetchJson(`${PH_ADDRESS_BASE}/barangay.json`);
  return barangayCache;
};

exports.findRegionByCode = async function (regionCode) {
  const regions = await exports.getAllRegions();
  return regions.find(r => r.region_code === regionCode) || null;
};

exports.findProvinceByCode = async function (provinceCode) {
  const provinces = await exports.getAllProvinces();
  return provinces.find(p => p.province_code === provinceCode) || null;
};

exports.findCityByCode = async function (cityCode) {
  const cities = await exports.getAllCities();
  return cities.find(c => c.city_code === cityCode) || null;
};

exports.findBarangayByCode = async function (brgyCode) {
  const barangays = await exports.getAllBarangays();
  return barangays.find(b => b.brgy_code === brgyCode) || null;
};