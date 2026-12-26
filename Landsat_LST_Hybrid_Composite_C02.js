/**
 * ===================================================
 * LANDSAT-BASED LAND SURFACE TEMPERATURE ESTIMATION
 * ===================================================
 *
 * Research workflow adapted from Oad et al. (2023)
 *
 * Publication:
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
 * Original workflow credit:
 * Oad et al. (2023), including Abdelrazek Elnashar
 * https://orcid.org/0000-0001-8008-5670
 *
 * Primary LST retrieval algorithm:
 * Ermida et al. (2020)
 * https://doi.org/10.3390/rs12091471
 *
 * Platform: Google Earth Engine (GEE)
 * Dataset: Landsat Collection 2
 * Export Grid Resolution: 30 m
 * Output Units: Degrees Celsius (°C)
 *
 * This is a generalized and modernized adaptation,
 * not the exact historical publication code.
 *
 * ===================================================
 */


// ---------------------------------------------------
// 1. USER-DEFINED PARAMETERS
// ---------------------------------------------------

// Define the region of interest (ROI).
// Replace the example coordinates with your study area.

var ROI = ee.Geometry.Rectangle([
  18.0, 53.0, 18.5, 53.5
]);

// Alternatively, draw your study area:
// var ROI = geometry;

// Alternatively, import a shapefile or asset:
// var ROI = ee.FeatureCollection('YOUR_ASSET_ID').geometry();


// Select Landsat satellite: L4, L5, L7 or L8

var satellite = 'L5';


// Define analysis period.
// The end date is exclusive.

var dateStart = '1990-01-01';
var dateEnd = '1991-01-01';


// Enable NDVI-based emissivity correction.

var useNdvi = true;


// Temporal aggregation: 'median' or 'mean'.
// Median retains the original publication workflow.

var compositeStatistic = 'median';


// Temperature constraints from the original code.

var applyOriginalClamp = true;
var minLST = -43;
var maxLST = 77;


// Optional scene-level cloud cover restriction.
// Set to 10 for cloud cover below 10%.

var maxSceneCloud = null;


// Export settings

var exportScale = 30;
var exportCRS = 'EPSG:4326';
var exportFolder = 'Landsat_LST_Hybrid';


// ---------------------------------------------------
// 2. IMPORT ORIGINAL LST MODULE
// ---------------------------------------------------

var LandsatLST = require(
  'users/sofiaermida/landsat_smw_lst:modules/Landsat_LST.js'
);


// ---------------------------------------------------
// 3. DEFINE LANDSAT COLLECTIONS AND SPECTRAL BANDS
// ---------------------------------------------------

var sensors = {

  L4: {
    id: 'LT04',
    red: 'SR_B3',
    nir: 'SR_B4',
    tir: 'B6'
  },

  L5: {
    id: 'LT05',
    red: 'SR_B3',
    nir: 'SR_B4',
    tir: 'B6'
  },

  L7: {
    id: 'LE07',
    red: 'SR_B3',
    nir: 'SR_B4',
    tir: 'B6_VCID_1'
  },

  L8: {
    id: 'LC08',
    red: 'SR_B4',
    nir: 'SR_B5',
    tir: 'B10'
  }

};

var sensor = sensors[satellite];

if (!sensor) {
  throw new Error('Choose L4, L5, L7 or L8.');
}


// ---------------------------------------------------
// 4. OPTIONAL SCENE-LEVEL CLOUD FILTER
// ---------------------------------------------------

function filterCloudCover(collection) {

  return maxSceneCloud === null
    ? collection
    : collection.filter(
        ee.Filter.lt('CLOUD_COVER', maxSceneCloud)
      );

}


// ---------------------------------------------------
// 5. ASTER-BASED LAND SURFACE TEMPERATURE
// ---------------------------------------------------

var primary = filterCloudCover(

  LandsatLST.collection(
    satellite,
    dateStart,
    dateEnd,
    ROI,
    useNdvi
  )

)
.select('LST')
.map(function(image) {

  return image
    .subtract(273.15)
    .rename('LST_Celsius')
    .copyProperties(image, ['system:time_start']);

});

print('ASTER-based LST collection:', primary);


// ---------------------------------------------------
// 6. LANDSAT COLLECTION 2 QUALITY MASKING
// ---------------------------------------------------

function maskC02(image) {

  // Mask fill, dilated cloud, cirrus,
  // cloud and cloud shadow.

  var qaMask = image.select('QA_PIXEL')
    .bitwiseAnd(31)
    .eq(0);


  // Mask radiometrically saturated pixels.

  var saturationMask = image
    .select('QA_RADSAT')
    .eq(0);

  return image
    .updateMask(qaMask)
    .updateMask(saturationMask);

}


// ---------------------------------------------------
// 7. IMPORT LANDSAT SURFACE REFLECTANCE
// ---------------------------------------------------

var SR = filterCloudCover(

  ee.ImageCollection(
    'LANDSAT/' + sensor.id + '/C02/T1_L2'
  )
  .filterDate(dateStart, dateEnd)
  .filterBounds(ROI)

)
.map(maskC02);


// ---------------------------------------------------
// 8. IMPORT LANDSAT THERMAL DATA
// ---------------------------------------------------

var TOA = filterCloudCover(

  ee.ImageCollection(
    'LANDSAT/' + sensor.id + '/C02/T1_TOA'
  )
  .filterDate(dateStart, dateEnd)
  .filterBounds(ROI)

)
.map(maskC02)
.select(
  [sensor.tir],
  ['Tb_K']
);


// Match reflectance and thermal observations
// using corresponding image identifiers.

var LandsatCollection = SR.combine(TOA, true);

print('Combined Landsat collection:',
      LandsatCollection);


// ---------------------------------------------------
// 9. LANDSAT-BASED SURFACE EMISSIVITY AND LST
// ---------------------------------------------------

function estimateAlternative(image) {


  // Apply Landsat Collection 2 reflectance scaling.

  var red = image.select(sensor.red)
    .multiply(0.0000275)
    .add(-0.2);

  var nir = image.select(sensor.nir)
    .multiply(0.0000275)
    .add(-0.2);


  // Calculate Soil Adjusted Vegetation Index (SAVI).

  var denominator = nir.add(red).add(0.5);

  var SAVI = nir
    .subtract(red)
    .multiply(1.5)
    .divide(denominator)
    .updateMask(denominator.neq(0));


  // Estimate Leaf Area Index (LAI).

  var SAVI_safe = SAVI.clamp(0.10, 0.688);

  var LAI = SAVI_safe.expression(

    '-log((0.69 - SAVI) / 0.59) / 0.91',

    {
      SAVI: SAVI_safe
    }

  )
  .where(SAVI.lte(0.10), 0)
  .where(SAVI.gt(0.688), 6)
  .rename('LAI');


  // Estimate narrowband surface emissivity.

  var emissivity = LAI
    .multiply(0.0033)
    .add(0.970)
    .where(LAI.gt(3), 0.98)
    .rename('Emissivity');


  // Retrieve thermal brightness temperature.

  var Tb = image.select('Tb_K');


  // Calculate emissivity-corrected LST.
  // Empirical constants retained from the original
  // research workflow.

  var LST = Tb.expression(

    'Tb / (1 + ((1.122e-5 * Tb / 1.438e-2) * log(em))) - 273.15',

    {
      Tb: Tb,
      em: emissivity
    }

  )
  .updateMask(Tb.gt(0))
  .updateMask(emissivity.gt(0))
  .rename('LST_Celsius');


  return LST.copyProperties(
    image,
    ['system:time_start']
  );

}


var secondary = LandsatCollection
  .map(estimateAlternative);


print('Landsat-based LST collection:', secondary);

print('ASTER-based image count:', primary.size());

print('Landsat-based image count:', secondary.size());


// ---------------------------------------------------
// 10. TEMPORAL AGGREGATION
// ---------------------------------------------------

function createComposite(collection) {

  var image;

  if (compositeStatistic === 'median') {

    image = collection.median();

  } else if (compositeStatistic === 'mean') {

    image = collection.mean();

  } else {

    throw new Error('Select median or mean.');

  }


  // Apply original temperature constraints.

  if (applyOriginalClamp) {

    image = image.clamp(minLST, maxLST);

  }


  return image
    .clip(ROI)
    .rename('LST_Celsius')
    .float();

}


// ASTER-based LST composite.

var LST1 = createComposite(primary);


// Landsat-based LST composite.

var LST2 = createComposite(secondary);


// ---------------------------------------------------
// 11. COMBINE ASTER AND LANDSAT LST
// ---------------------------------------------------

// Retain valid ASTER-based LST pixels.
// Fill missing pixels using Landsat-based LST.

var LST3 = LST1
  .unmask(LST2)
  .clip(ROI)
  .rename('LST_Celsius')
  .float();


print('ASTER-based LST:', LST1);

print('Landsat-based LST:', LST2);

print('Combined LST:', LST3);


// ---------------------------------------------------
// 12. VISUALIZATION PARAMETERS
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


Map.centerObject(ROI, 9);


Map.addLayer(
  LST1,
  LSTVis,
  'LST - ASTER',
  false
);


Map.addLayer(
  LST2,
  LSTVis,
  'LST - Landsat',
  false
);


Map.addLayer(
  LST3,
  LSTVis,
  'LST - ASTER-Landsat Combined'
);


// ---------------------------------------------------
// 13. VALID OBSERVATION COUNTS
// ---------------------------------------------------

Map.addLayer(

  primary.count().clip(ROI),

  {
    min: 0,
    max: 30
  },

  'ASTER Valid Observation Count',

  false

);


Map.addLayer(

  secondary.count().clip(ROI),

  {
    min: 0,
    max: 30
  },

  'Landsat Valid Observation Count',

  false

);


// ---------------------------------------------------
// 14. CALCULATE REGIONAL MEAN LST
// ---------------------------------------------------

var regionalMean = LST3.reduceRegion({

  reducer: ee.Reducer.mean(),

  geometry: ROI,

  scale: exportScale,

  crs: exportCRS,

  maxPixels: 1e10,

  tileScale: 4

});


print(
  'Regional mean of combined LST composite (°C):',
  regionalMean
);


// ---------------------------------------------------
// 15. EXPORT ALL THREE LST PRODUCTS
// ---------------------------------------------------

var suffix = satellite
  + '_'
  + compositeStatistic
  + '_'
  + dateStart.replace(/-/g, '')
  + '_'
  + dateEnd.replace(/-/g, '');


// Define export function.

function exportLST(image, label) {

  var name = 'LST_' + label + '_' + suffix;

  Export.image.toDrive({

    image: image,

    description: name,

    folder: exportFolder,

    fileNamePrefix: name,

    region: ROI,

    scale: exportScale,

    crs: exportCRS,

    maxPixels: 1e13,

    fileFormat: 'GeoTIFF'

  });

}


// Export ASTER-based LST.

exportLST(
  LST1,
  'ASTER'
);


// Export Landsat-based LST.

exportLST(
  LST2,
  'Landsat'
);


// Export combined ASTER-Landsat LST.

exportLST(
  LST3,
  'ASTER_Landsat'
);


// ===================================================
// END OF SCRIPT
// ===================================================
