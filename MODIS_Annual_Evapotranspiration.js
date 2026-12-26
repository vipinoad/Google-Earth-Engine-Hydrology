/**
 * ===================================================
 * MODIS-BASED ANNUAL EVAPOTRANSPIRATION ESTIMATION
 * ===================================================
 *
 * Author: Vipin Kumar Oad
 * Platform: Google Earth Engine (GEE)
 * Dataset: MODIS MOD16A2GF Collection 6.1
 * Spatial Resolution: 500 m
 * Temporal Resolution: 8 days
 * Output Units: mm/year
 *
 * Description:
 * This script estimates annual evapotranspiration
 * for a user-defined geographical region using
 * MODIS satellite data.
 *
 * Users can customize the study area, analysis year,
 * visualization parameters and export settings.
 *
 * Dataset documentation:
 * https://developers.google.com/earth-engine/datasets/catalog/MODIS_061_MOD16A2GF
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

// Alternatively, draw a study area in Google Earth Engine
// and replace the above variable with:
// var ROI = geometry;

// Alternatively, import your own shapefile:
// var ROI = ee.FeatureCollection('YOUR_ASSET_ID').geometry();


// Specify the analysis year

var year = 2010;


// Define export settings

var exportScale = 500;
var exportCRS = 'EPSG:4326';
var exportFolder = 'MODIS_Evapotranspiration';


// Require complete annual coverage for each pixel

var requireCompleteCoverage = true;


// ---------------------------------------------------
// 2. DEFINE ANALYSIS PERIOD
// ---------------------------------------------------

var startDate = ee.Date.fromYMD(year, 1, 1);
var endDate = startDate.advance(1, 'year');


// ---------------------------------------------------
// 3. IMPORT MODIS EVAPOTRANSPIRATION DATA
// ---------------------------------------------------

var dataset = ee.ImageCollection('MODIS/061/MOD16A2GF')
  .filterDate(startDate, endDate)
  .filterBounds(ROI)
  .select('ET');


// ---------------------------------------------------
// 4. DATA PREPROCESSING
// ---------------------------------------------------

var ET = dataset.map(function(image) {

  // Mask values outside the documented valid range

  var validMask = image.gte(-32767)
    .and(image.lte(32700));

  // Apply MODIS scale factor

  return image
    .updateMask(validMask)
    .multiply(0.1)
    .rename('ET_mm')
    .clip(ROI)
    .copyProperties(image, ['system:time_start']);
});


// ---------------------------------------------------
// 5. CHECK TEMPORAL COVERAGE
// ---------------------------------------------------

var expectedComposites = endDate
  .difference(startDate, 'day')
  .divide(8)
  .ceil();

var validCount = ET.count();

print('Analysis year:', year);

print('Expected number of composites:',
      expectedComposites);

print('Available MODIS composites:', ET.size());

print('Processed ET collection:', ET);


// ---------------------------------------------------
// 6. CALCULATE ANNUAL EVAPOTRANSPIRATION
// ---------------------------------------------------

var AnnualET = ET.sum()
  .rename('Annual_ET_mm')
  .float();


// Optionally mask pixels with incomplete annual coverage

if (requireCompleteCoverage) {

  AnnualET = AnnualET.updateMask(
    validCount.eq(expectedComposites)
  );

}

print('Annual evapotranspiration:', AnnualET);


// ---------------------------------------------------
// 7. VISUALIZATION PARAMETERS
// ---------------------------------------------------

var ETVis = {
  min: 0,
  max: 2000,
  palette: [
    'ffffff',
    'fcd163',
    '99b718',
    '66a000',
    '3e8601',
    '207401',
    '056201',
    '004c00',
    '011301'
  ]
};


// ---------------------------------------------------
// 8. DISPLAY RESULTS
// ---------------------------------------------------

Map.centerObject(ROI, 8);

Map.addLayer(
  AnnualET,
  ETVis,
  'Annual Evapotranspiration ' + year
);

Map.addLayer(
  ROI,
  {color: 'red'},
  'Study Area',
  false
);

Map.addLayer(
  validCount,
  {min: 0, max: 46},
  'Valid ET Observations',
  false
);


// ---------------------------------------------------
// 9. EXPORT RESULTS TO GOOGLE DRIVE
// ---------------------------------------------------

Export.image.toDrive({
  image: AnnualET,
  description: 'Annual_ET_' + year,
  folder: exportFolder,
  fileNamePrefix: 'MODIS_Annual_ET_' + year,
  region: ROI,
  scale: exportScale,
  crs: exportCRS,
  maxPixels: 1e13,
  fileFormat: 'GeoTIFF'
});


// ===================================================
// END OF SCRIPT
// ===================================================
