/**
 * ===================================================
 * LANDSAT-BASED MEAN NDWI ESTIMATION
 * ===================================================
 *
 * Research workflow adapted by: Vipin Kumar Oad
 * Platform: Google Earth Engine (GEE)
 * Dataset: Landsat Collection 2, Level 2, Tier 1
 * Spatial Resolution: 30 m
 * Output: Mean Normalized Difference Water Index
 *
 * Description:
 * This script calculates mean NDWI for a user-defined
 * geographical region and analysis period using
 * Landsat satellite imagery.
 *
 * Related scientific publication:
 *
 * Oad, V. K., Szymkiewicz, A., Khan, N. A.,
 * Ashraf, S., Nawaz, R., Elnashar, A., Saad, S.,
 * & Qureshi, A. H. (2023).
 *
 * Time series analysis and impact assessment of the
 * temperature changes on the vegetation and the water
 * availability: A case study of Bakun-Murum Catchment
 * Region in Malaysia.
 *
 * Remote Sensing Applications: Society and Environment,
 * 29, 100915.
 *
 * DOI: https://doi.org/10.1016/j.rsase.2022.100915
 *
 * NDWI methodology:
 * McFeeters (1996).
 * https://doi.org/10.1080/01431169608948714
 *
 * The conventional NDWI formula is used by default.
 * The original supplied script's reversed band order
 * is available as an optional configuration.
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

// Alternatively, draw your study area:
// var ROI = geometry;

// Alternatively, import a shapefile or Earth Engine asset:
// var ROI = ee.FeatureCollection('YOUR_ASSET_ID').geometry();


// Select Landsat satellite: L4, L5, L7, L8 or L9

var satellite = 'L8';


// Define the analysis period.
// The end date is exclusive.

var dateStart = '2020-01-01';
var dateEnd = '2021-01-01';


// Enable pixel-level cloud and quality masking.

var applyCloudMask = true;


// Optional scene-level cloud cover restriction.
// Set to 10 for cloud cover below 10%.

var maxSceneCloud = null;


// NDWI calculation convention.
//
// false: Conventional NDWI (Green - NIR)/(Green + NIR)
// true:  Original band order (NIR - Green)/(NIR + Green)

var useOriginalBandOrder = false;


// Minimum valid observations required per pixel.

var minValidObservations = 1;


// Export settings

var exportScale = 30;
var exportCRS = 'EPSG:4326';
var exportFolder = 'Landsat_NDWI';


// ---------------------------------------------------
// 2. DEFINE LANDSAT COLLECTIONS AND SPECTRAL BANDS
// ---------------------------------------------------

var sensors = {

  L4: {
    collection: 'LANDSAT/LT04/C02/T1_L2',
    green: 'SR_B2',
    nir: 'SR_B4'
  },

  L5: {
    collection: 'LANDSAT/LT05/C02/T1_L2',
    green: 'SR_B2',
    nir: 'SR_B4'
  },

  L7: {
    collection: 'LANDSAT/LE07/C02/T1_L2',
    green: 'SR_B2',
    nir: 'SR_B4'
  },

  L8: {
    collection: 'LANDSAT/LC08/C02/T1_L2',
    green: 'SR_B3',
    nir: 'SR_B5'
  },

  L9: {
    collection: 'LANDSAT/LC09/C02/T1_L2',
    green: 'SR_B3',
    nir: 'SR_B5'
  }

};


var sensor = sensors[satellite];

if (!sensor) {
  throw new Error('Choose L4, L5, L7, L8 or L9.');
}


// Identify the calculation convention.

var indexName = useOriginalBandOrder
  ? 'Reverse_NDWI'
  : 'NDWI';


// ---------------------------------------------------
// 3. IMPORT LANDSAT IMAGE COLLECTION
// ---------------------------------------------------

var dataset = ee.ImageCollection(sensor.collection)

  .filterDate(dateStart, dateEnd)

  .filterBounds(ROI);


// Apply optional scene-level cloud filtering.

if (maxSceneCloud !== null) {

  dataset = dataset.filter(
    ee.Filter.lt('CLOUD_COVER', maxSceneCloud)
  );

}


print('Selected satellite:', satellite);

print('Selected water index:', indexName);

print('Number of Landsat images:', dataset.size());

print('Original Landsat collection:', dataset);


// ---------------------------------------------------
// 4. CLOUD AND QUALITY MASKING
// ---------------------------------------------------

function maskLandsat(image) {

  // Mask fill, dilated cloud, cirrus,
  // cloud and cloud shadow pixels.

  var cloudMask = image.select('QA_PIXEL')
    .bitwiseAnd(31)
    .eq(0);


  // Mask radiometrically saturated pixels.

  var saturationMask = image.select('QA_RADSAT')
    .eq(0);


  return image

    .updateMask(cloudMask)

    .updateMask(saturationMask);

}


if (applyCloudMask) {

  dataset = dataset.map(maskLandsat);

}


// ---------------------------------------------------
// 5. APPLY SURFACE REFLECTANCE SCALE FACTORS
// ---------------------------------------------------

function applyScaleFactors(image) {

  var opticalBands = image.select('SR_B.*')

    .multiply(0.0000275)

    .add(-0.2);


  return image.addBands(
    opticalBands,
    null,
    true
  );

}


var scaledImages = dataset.map(applyScaleFactors);

print('Scaled Landsat collection:', scaledImages);


// ---------------------------------------------------
// 6. CALCULATE NDWI
// ---------------------------------------------------

function calculateNDWI(image) {

  // Select band order according to the chosen method.

  var bands = useOriginalBandOrder

    ? [sensor.nir, sensor.green]

    : [sensor.green, sensor.nir];


  // Identify the denominator.

  var denominator = image.select(sensor.green)

    .add(image.select(sensor.nir));


  // Calculate normalized difference.

  var NDWI = image.normalizedDifference(bands)

    .updateMask(denominator.neq(0))

    .rename(indexName)

    .copyProperties(image, ['system:time_start']);


  return NDWI;

}


var NDWIcollection = scaledImages.map(
  calculateNDWI
);


print('NDWI image collection:', NDWIcollection);


// ---------------------------------------------------
// 7. CHECK VALID OBSERVATIONS
// ---------------------------------------------------

var validCount = NDWIcollection

  .count()

  .clip(ROI);


print('Valid NDWI observations:', validCount);


// ---------------------------------------------------
// 8. CALCULATE TEMPORAL MEAN NDWI
// ---------------------------------------------------

var MeanNDWI = NDWIcollection

  .mean()

  .updateMask(validCount.gte(minValidObservations))

  .clip(ROI)

  .rename('Mean_' + indexName)

  .float();


print('Mean water index:', MeanNDWI);


// ---------------------------------------------------
// 9. CALCULATE REGIONAL MEAN NDWI
// ---------------------------------------------------

var RegionalMeanNDWI = MeanNDWI.reduceRegion({

  reducer: ee.Reducer.mean(),

  geometry: ROI,

  scale: exportScale,

  crs: exportCRS,

  maxPixels: 1e10,

  tileScale: 4

});


print('Regional Mean NDWI:', RegionalMeanNDWI);


// ---------------------------------------------------
// 10. VISUALIZATION PARAMETERS
// ---------------------------------------------------

var palette = [

  '8c510a',
  'd8b365',
  'f6e8c3',
  'f5f5f5',
  'c7eae5',
  '5ab4ac',
  '01665e',
  '08306b'

];


// Reverse the colour palette if using original band order.

if (useOriginalBandOrder) {

  palette = palette.reverse();

}


var NDWIVis = {

  min: -1,

  max: 1,

  palette: palette

};


// ---------------------------------------------------
// 11. DISPLAY RESULTS
// ---------------------------------------------------

Map.centerObject(ROI, 9);


Map.addLayer(
  MeanNDWI,
  NDWIVis,
  'Mean ' + indexName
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
  'Valid NDWI Observations',
  false
);


// ---------------------------------------------------
// 12. EXPORT NDWI TO GOOGLE DRIVE
// ---------------------------------------------------

var exportName = 'Landsat_' + satellite
  + '_Mean_' + indexName
  + '_'
  + dateStart.replace(/-/g, '')
  + '_'
  + dateEnd.replace(/-/g, '');


Export.image.toDrive({

  image: MeanNDWI,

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
