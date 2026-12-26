/**************************************************************
 * LEAF AREA INDEX (LAI) ESTIMATION
 * Using Landsat 8/9 and Google Earth Engine
 *
 * Author: Vipin Kumar Oad
 *
 * Method:
 *   Soil-Adjusted Vegetation Index (SAVI)
 *   Empirical SAVI-LAI relationship (SEBAL)
 *
 * Satellite datasets:
 *   Landsat 8 Collection 2 Level 2
 *   Landsat 9 Collection 2 Level 2
 *
 * Spatial resolution: 30 m
 *
 * Outputs:
 *   - SAVI image collection
 *   - LAI image collection
 *   - Temporal mean SAVI
 *   - Temporal mean LAI
 *   - Number of valid observations
 *   - GeoTIFF export
 *
 * References:
 *   Huete (1988)
 *   Waters et al. (2002), SEBAL
 *
 * Users can customize the study area, satellite,
 * date range and SAVI adjustment factor.
 **************************************************************/


// ============================================================
// 1. DEFINE REGION OF INTEREST (ROI)
// ============================================================

// Option 1: Draw a geometry in the Earth Engine Code Editor
// and name the imported geometry "geometry".

var ROI = geometry;


// Option 2: Import a study area from Earth Engine Assets.

// var ROI = ee.FeatureCollection(
//   'projects/YOUR_PROJECT/assets/YOUR_STUDY_AREA'
// ).geometry();


// ============================================================
// 2. USER-DEFINED PARAMETERS
// ============================================================

// Available satellite options:
// 'L8'   = Landsat 8
// 'L9'   = Landsat 9
// 'Both' = Landsat 8 and Landsat 9

var satellite = 'L9';


// Analysis period
// The end date is exclusive.

var startDate = '2022-01-01';
var endDate = '2022-02-01';


// SAVI soil brightness adjustment factor
//
// 0.1 = Original SEBAL SAVI-LAI formulation
// 0.5 = Common intermediate SAVI adjustment
// 1.0 = Sparse vegetation / original script setting

var L = 0.1;


// Maximum estimated LAI

var maxLAI = 6;


// Spatial resolution in metres

var scale = 30;


// ============================================================
// 3. LOAD LANDSAT IMAGE COLLECTIONS
// ============================================================

var landsat8 = ee.ImageCollection(
  'LANDSAT/LC08/C02/T1_L2'
);

var landsat9 = ee.ImageCollection(
  'LANDSAT/LC09/C02/T1_L2'
);


var dataset;

if (satellite === 'L8') {

  dataset = landsat8;

} else if (satellite === 'L9') {

  dataset = landsat9;

} else if (satellite === 'Both') {

  dataset = landsat8.merge(landsat9);

} else {

  throw new Error(
    'Select L8, L9 or Both as the satellite.'
  );

}


// Filter images by date and region

dataset = dataset
  .filterDate(startDate, endDate)
  .filterBounds(ROI)
  .sort('system:time_start');


print('Original Landsat collection:', dataset);

print('Number of available images:', dataset.size());


// ============================================================
// 4. CLOUD MASKING AND SURFACE REFLECTANCE SCALING
// ============================================================

function preprocessLandsat(image) {

  // Mask fill, dilated cloud, cirrus, cloud,
  // cloud shadow and snow.

  var cloudMask = image.select('QA_PIXEL')
    .bitwiseAnd(63)
    .eq(0);


  // Mask radiometrically saturated pixels.

  var saturationMask = image.select('QA_RADSAT')
    .eq(0);


  // Apply surface reflectance scaling to
  // the red and near-infrared bands.

  var opticalBands = image.select([
    'SR_B4',
    'SR_B5'
  ])
    .multiply(0.0000275)
    .add(-0.2);


  return opticalBands
    .updateMask(cloudMask)
    .updateMask(saturationMask)
    .clip(ROI)
    .copyProperties(image, ['system:time_start']);

}


// Apply preprocessing to all Landsat images

var images = dataset.map(preprocessLandsat);

print('Preprocessed Landsat collection:', images);


// ============================================================
// 5. CALCULATE SOIL-ADJUSTED VEGETATION INDEX (SAVI)
// ============================================================

function calculateSAVI(image) {

  var NIR = image.select('SR_B5');

  var RED = image.select('SR_B4');


  // Denominator of the SAVI equation

  var denominator = NIR.add(RED).add(L);


  // Calculate SAVI while excluding invalid denominators.

  var SAVI = NIR.subtract(RED)
    .multiply(1 + L)
    .divide(denominator)
    .updateMask(denominator.gt(0))
    .rename('SAVI')
    .float();


  return SAVI
    .copyProperties(image, ['system:time_start']);

}


// Generate SAVI image collection

var SAVI = images.map(calculateSAVI);

print('SAVI image collection:', SAVI);


// ============================================================
// 6. CALCULATE LEAF AREA INDEX (LAI)
// ============================================================

function calculateLAI(image) {

  var savi = image.select('SAVI');


  // Prevent invalid logarithmic calculations by
  // restricting the logarithm argument to positive values.

  var logArgument = savi.multiply(-1)
    .add(0.69)
    .divide(0.59)
    .max(0.000001);


  // Empirical SEBAL-based LAI equation:
  //
  // LAI = -ln((0.69 - SAVI) / 0.59) / 0.91

  var LAI = logArgument
    .log()
    .multiply(-1)
    .divide(0.91);


  // Restrict LAI to the selected physical/model range.
  // SAVI values <= 0.10 produce LAI = 0.
  // High SAVI values are capped at maxLAI.

  LAI = LAI
    .clamp(0, maxLAI)
    .rename('LAI')
    .float();


  return LAI
    .copyProperties(image, ['system:time_start']);

}


// Generate LAI image collection

var LAIs = SAVI.map(calculateLAI);

print('LAI image collection:', LAIs);


// ============================================================
// 7. CALCULATE TEMPORAL MEAN SAVI AND LAI
// ============================================================

var SAVI_MEAN = SAVI.mean()
  .rename('SAVI_mean')
  .clip(ROI)
  .float();


var LAI_MEAN = LAIs.mean()
  .rename('LAI_mean')
  .clip(ROI)
  .float();


print('Mean SAVI:', SAVI_MEAN);

print('Mean LAI:', LAI_MEAN);


// Number of valid LAI observations per pixel

var validObservations = LAIs.count()
  .rename('valid_observations')
  .clip(ROI);

print('Valid LAI observations:', validObservations);


// ============================================================
// 8. VISUALIZATION PARAMETERS
// ============================================================

var saviVis = {
  min: -0.2,
  max: 0.8,
  palette: [
    '313695',
    '74add1',
    'ffffbf',
    'a6d96a',
    '1a9850',
    '006837'
  ]
};


var laiVis = {
  min: 0,
  max: maxLAI,
  palette: [
    'ffffff',
    'ffffcc',
    'd9f0a3',
    'addd8e',
    '78c679',
    '31a354',
    '006837'
  ]
};


var countVis = {
  min: 0,
  max: 10,
  palette: [
    'ffffff',
    'ffffb2',
    'fecc5c',
    'fd8d3c',
    'e31a1c'
  ]
};


// ============================================================
// 9. DISPLAY RESULTS
// ============================================================

Map.centerObject(ROI, 10);


Map.addLayer(
  SAVI_MEAN,
  saviVis,
  'Mean SAVI',
  false
);


Map.addLayer(
  LAI_MEAN,
  laiVis,
  'Mean LAI'
);


Map.addLayer(
  validObservations,
  countVis,
  'Valid LAI Observations',
  false
);


// ============================================================
// 10. CALCULATE REGIONAL LAI STATISTICS
// ============================================================

var laiStatistics = LAI_MEAN.reduceRegion({

  reducer: ee.Reducer.mean()
    .combine({
      reducer2: ee.Reducer.minMax(),
      sharedInputs: true
    })
    .combine({
      reducer2: ee.Reducer.stdDev(),
      sharedInputs: true
    }),

  geometry: ROI,
  scale: scale,
  maxPixels: 1e13,
  tileScale: 4

});


print('Regional LAI statistics:', laiStatistics);


// ============================================================
// 11. GENERATE LAI TIME SERIES
// ============================================================

var laiChart = ui.Chart.image.series({

  imageCollection: LAIs,
  region: ROI,
  reducer: ee.Reducer.mean(),
  scale: scale,
  xProperty: 'system:time_start'

})
.setOptions({

  title: 'Mean Leaf Area Index Time Series',

  hAxis: {
    title: 'Date',
    format: 'YYYY-MM-dd'
  },

  vAxis: {
    title: 'LAI (m²/m²)',
    viewWindow: {
      min: 0,
      max: maxLAI
    }
  },

  lineWidth: 2,
  pointSize: 4,
  colors: ['2e7d32'],

  legend: {
    position: 'none'
  }

});


print(laiChart);


// ============================================================
// 12. EXPORT MEAN LAI TO GOOGLE DRIVE
// ============================================================

Export.image.toDrive({

  image: LAI_MEAN,

  description: 'LAI_Mean_' + satellite,

  folder: 'GEE_LAI',

  fileNamePrefix: 'LAI_Mean_' + satellite,

  region: ROI,

  scale: scale,

  maxPixels: 1e13,

  fileFormat: 'GeoTIFF'

});


// ============================================================
// 13. OPTIONAL: EXPORT MEAN SAVI
// ============================================================

/*
Export.image.toDrive({

  image: SAVI_MEAN,
  description: 'SAVI_Mean_' + satellite,
  folder: 'GEE_LAI',
  region: ROI,
  scale: scale,
  maxPixels: 1e13,
  fileFormat: 'GeoTIFF'

});
*/


// ============================================================
// 14. OPTIONAL: EXPORT VALID OBSERVATION COUNT
// ============================================================

/*
Export.image.toDrive({

  image: validObservations,
  description: 'LAI_Valid_Observations',
  folder: 'GEE_LAI',
  region: ROI,
  scale: scale,
  maxPixels: 1e13,
  fileFormat: 'GeoTIFF'

});
*/


// ============================================================
// END OF SCRIPT
// ============================================================
