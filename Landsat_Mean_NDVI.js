/**
 * ===================================================
 * LANDSAT-BASED MEAN NDVI ESTIMATION
 * ===================================================
 *
 * Research workflow adapted by: Vipin Kumar Oad
 * Platform: Google Earth Engine (GEE)
 * Dataset: Landsat Collection 2, Level 2, Tier 1
 * Spatial Resolution: 30 m
 * Output: Mean Normalized Difference Vegetation Index
 *
 * Description:
 * This script calculates mean NDVI for a user-defined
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
 * This script is a generalized adaptation of the
 * research workflow for application in other regions.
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


// Minimum valid observations required per pixel.

var minValidObservations = 1;


// Export settings

var exportScale = 30;
var exportCRS = 'EPSG:4326';
var exportFolder = 'Landsat_NDVI';


// ---------------------------------------------------
// 2. DEFINE LANDSAT COLLECTIONS AND SPECTRAL BANDS
// ---------------------------------------------------

var sensors = {

  L4: {
    collection: 'LANDSAT/LT04/C02/T1_L2',
    red: 'SR_B3',
    nir: 'SR_B4'
  },

  L5: {
    collection: 'LANDSAT/LT05/C02/T1_L2',
    red: 'SR_B3',
    nir: 'SR_B4'
  },

  L7: {
    collection: 'LANDSAT/LE07/C02/T1_L2',
    red: 'SR_B3',
    nir: 'SR_B4'
  },

  L8: {
    collection: 'LANDSAT/LC08/C02/T1_L2',
    red: 'SR_B4',
    nir: 'SR_B5'
  },

  L9: {
    collection: 'LANDSAT/LC09/C02/T1_L2',
    red: 'SR_B4',
    nir: 'SR_B5'
  }

};

var sensor = sensors[satellite];

if (!sensor) {
  throw new Error('Choose L4, L5, L7, L8 or L9.');
}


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
// 6. CALCULATE NDVI
// ---------------------------------------------------

function calculateNDVI(image) {

  // NDVI = (NIR - Red) / (NIR + Red)

  var denominator = image.select(sensor.nir)
    .add(image.select(sensor.red));


  var NDVI = image.normalizedDifference([
    sensor.nir,
    sensor.red
  ])

  .updateMask(denominator.neq(0))

  .rename('NDVI')

  .copyProperties(image, ['system:time_start']);


  return NDVI;

}


var NDVIcollection = scaledImages.map(
  calculateNDVI
);

print('NDVI image collection:', NDVIcollection);


// ---------------------------------------------------
// 7. CHECK VALID OBSERVATIONS
// ---------------------------------------------------

var validCount = NDVIcollection

  .count()

  .clip(ROI);


print('Valid NDVI observations:', validCount);


// ---------------------------------------------------
// 8. CALCULATE TEMPORAL MEAN NDVI
// ---------------------------------------------------

var MeanNDVI = NDVIcollection

  .mean()

  .updateMask(validCount.gte(minValidObservations))

  .clip(ROI)

  .rename('Mean_NDVI')

  .float();


print('Mean NDVI:', MeanNDVI);


// ---------------------------------------------------
// 9. CALCULATE REGIONAL MEAN NDVI
// ---------------------------------------------------

var RegionalMeanNDVI = MeanNDVI.reduceRegion({

  reducer: ee.Reducer.mean(),

  geometry: ROI,

  scale: exportScale,

  crs: exportCRS,

  maxPixels: 1e10,

  tileScale: 4

});


print('Regional Mean NDVI:', RegionalMeanNDVI);


// ---------------------------------------------------
// 10. VISUALIZATION PARAMETERS
// ---------------------------------------------------

var NDVIVis = {

  min: -1,

  max: 1,

  palette: [
    '2166ac',
    '67a9cf',
    'f7f7f7',
    'd9ef8b',
    '91cf60',
    '1a9850',
    '006837'
  ]

};


// ---------------------------------------------------
// 11. DISPLAY RESULTS
// ---------------------------------------------------

Map.centerObject(ROI, 9);


Map.addLayer(
  MeanNDVI,
  NDVIVis,
  'Mean NDVI'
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
  'Valid NDVI Observations',
  false
);


// ---------------------------------------------------
// 12. EXPORT NDVI TO GOOGLE DRIVE
// ---------------------------------------------------

var exportName = 'Landsat_' + satellite
  + '_Mean_NDVI_'
  + dateStart.replace(/-/g, '')
  + '_'
  + dateEnd.replace(/-/g, '');


Export.image.toDrive({

  image: MeanNDVI,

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
