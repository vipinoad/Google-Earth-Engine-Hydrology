/**
 * ===================================================
 * LANDSAT-BASED LAND SURFACE TEMPERATURE ESTIMATION
 * ===================================================
 *
 * Research workflow adapted by: Vipin Kumar Oad
 * Platform: Google Earth Engine (GEE)
 * Dataset: Landsat Satellite Imagery
 * Method: Statistical Mono-Window (SMW) Algorithm
 * Export Grid Resolution: 30 m
 * Output Units: Degrees Celsius (°C)
 *
 * Description:
 * This script estimates land surface temperature
 * (LST) for a user-defined geographical region
 * and analysis period using Landsat satellite data.
 *
 * The script utilizes the Landsat LST retrieval
 * module developed by Ermida et al. (2020).
 *
 * Original algorithm reference:
 * https://doi.org/10.3390/rs12091471
 *
 * Original repository:
 * https://github.com/sofiaermida/Landsat_SMW_LST
 *
 * ===================================================
 */


// ---------------------------------------------------
// 1. USER-DEFINED PARAMETERS
// ---------------------------------------------------

// Define the region of interest (ROI).
// Replace these example coordinates with your study area.

var ROI = ee.Geometry.Rectangle([
  18.0, 53.0, 18.5, 53.5
]);

// Alternatively, draw a study area in Google Earth Engine:
// var ROI = geometry;

// Alternatively, import your own shapefile:
// var ROI = ee.FeatureCollection('YOUR_ASSET_ID').geometry();


// Select Landsat satellite
// Supported by the published method: L4, L5, L7, L8

var satellite = 'L5';


// Define the analysis period
// The end date is exclusive.

var date_start = '1990-01-01';
var date_end = '1991-01-01';


// Enable NDVI-based emissivity correction

var use_ndvi = true;


// Define export settings

var exportScale = 30;
var exportCRS = 'EPSG:4326';
var exportFolder = 'Landsat_LST';


// ---------------------------------------------------
// 2. IMPORT LANDSAT LST MODULE
// ---------------------------------------------------

// Original module developed by Ermida et al. (2020)

var LandsatLST = require(
  'users/sofiaermida/landsat_smw_lst:modules/Landsat_LST.js'
);


// ---------------------------------------------------
// 3. RETRIEVE LANDSAT IMAGE COLLECTION
// ---------------------------------------------------

var LandsatColl = LandsatLST.collection(
  satellite,
  date_start,
  date_end,
  ROI,
  use_ndvi
);

print('Selected satellite:', satellite);
print('Start date:', date_start);
print('End date:', date_end);
print('Landsat image collection:', LandsatColl);
print('Number of images:', LandsatColl.size());


// ---------------------------------------------------
// 4. CALCULATE MEDIAN LAND SURFACE TEMPERATURE
// ---------------------------------------------------

// Generate median composite of valid LST observations

var LST_Kelvin = LandsatColl
  .select('LST')
  .median()
  .clip(ROI);


// Convert Kelvin to degrees Celsius

var LST_Celsius = LST_Kelvin
  .subtract(273.15)
  .rename('LST_Celsius')
  .float();

print('Median LST (Kelvin):', LST_Kelvin);
print('Median LST (Celsius):', LST_Celsius);


// ---------------------------------------------------
// 5. CHECK VALID OBSERVATIONS
// ---------------------------------------------------

var validCount = LandsatColl
  .select('LST')
  .count()
  .clip(ROI);

print('Valid LST observations:', validCount);


// ---------------------------------------------------
// 6. VISUALIZATION PARAMETERS
// ---------------------------------------------------

var LSTVis = {
  min: -10,
  max: 45,
  palette: [
    '0000ff',
    '00ffff',
    '00ff00',
    'ffff00',
    'ffa500',
    'ff0000'
  ]
};


// ---------------------------------------------------
// 7. DISPLAY RESULTS
// ---------------------------------------------------

Map.centerObject(ROI, 9);

Map.addLayer(
  LST_Celsius,
  LSTVis,
  'Median Land Surface Temperature (°C)'
);

Map.addLayer(
  ROI,
  {color: 'black'},
  'Study Area',
  false
);

Map.addLayer(
  validCount,
  {min: 0, max: 30},
  'Valid LST Observations',
  false
);


// ---------------------------------------------------
// 8. EXPORT LAND SURFACE TEMPERATURE
// ---------------------------------------------------

var exportName = 'Landsat_' + satellite
  + '_Median_LST_'
  + date_start.replace(/-/g, '')
  + '_'
  + date_end.replace(/-/g, '');

Export.image.toDrive({
  image: LST_Celsius,
  description: exportName,
  folder: exportFolder,
  fileNamePrefix: exportName,
  region: ROI,
  scale: exportScale,
  crs: exportCRS,
  maxPixels: 1e13,
  fileFormat: 'GeoTIFF'
});


// ===================================================
// END OF SCRIPT
// ===================================================
