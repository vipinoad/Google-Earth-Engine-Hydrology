/**
 * ===================================================
 * LANDSAT MEAN LAND SURFACE TEMPERATURE AND TIME SERIES
 * ===================================================
 *
 * Research workflow adapted by: Vipin Kumar Oad
 * Original workflow credit: Abdelrazek Elnashar
 * ORCID: https://orcid.org/0000-0001-8008-5670
 *
 * Platform: Google Earth Engine (GEE)
 * Dataset: Landsat Collection 2
 * Export Grid Resolution: 30 m
 * Output Units: Degrees Celsius (°C)
 *
 * Description:
 * This script estimates land surface temperature,
 * combines ASTER-based and Landsat-based emissivity
 * approaches, and generates a regional mean LST
 * time series for a user-defined study area.
 *
 * SMW algorithm reference:
 * Ermida et al. (2020)
 * https://doi.org/10.3390/rs12091471
 *
 * ===================================================
 */


// ---------------------------------------------------
// 1. USER-DEFINED PARAMETERS
// ---------------------------------------------------

// Define the region of interest.

var ROI = ee.Geometry.Rectangle([
  18.0, 53.0, 18.5, 53.5
]);

// Alternatively, draw a study area:
// var ROI = geometry;

// Alternatively, import your own shapefile:
// var ROI = ee.FeatureCollection('YOUR_ASSET_ID').geometry();


// Select Landsat satellite: L4, L5, L7 or L8

var satellite = 'L5';


// Define the analysis period (end date is exclusive)

var date_start = '1990-01-01';
var date_end = '1991-01-01';


// Enable NDVI-based emissivity correction

var use_ndvi = true;


// Select temporal aggregation: 'mean' or 'median'

var compositeStatistic = 'mean';


// Export settings

var exportScale = 30;
var exportCRS = 'EPSG:4326';
var exportFolder = 'Landsat_Mean_LST';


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

  'L4': {
    id: 'LT04',
    red: 'SR_B3',
    nir: 'SR_B4',
    tir: 'B6'
  },

  'L5': {
    id: 'LT05',
    red: 'SR_B3',
    nir: 'SR_B4',
    tir: 'B6'
  },

  'L7': {
    id: 'LE07',
    red: 'SR_B3',
    nir: 'SR_B4',
    tir: 'B6_VCID_1'
  },

  'L8': {
    id: 'LC08',
    red: 'SR_B4',
    nir: 'SR_B5',
    tir: 'B10'
  }

};

var sensor = sensors[satellite];

if (!sensor) {
  throw new Error('Unsupported Landsat satellite.');
}


// ---------------------------------------------------
// 4. CLOUD AND QUALITY MASKING
// ---------------------------------------------------

function maskLandsat(image) {

  var qa = image.select('QA_PIXEL');

  // Mask fill, dilated cloud, cirrus,
  // cloud and cloud shadow pixels.

  var cloudMask = qa.bitwiseAnd(31).eq(0);

  // Mask radiometrically saturated pixels.

  var saturationMask = image
    .select('QA_RADSAT')
    .eq(0);

  return image
    .updateMask(cloudMask)
    .updateMask(saturationMask);
}


// ---------------------------------------------------
// 5. RETRIEVE ASTER-BASED LANDSAT LST
// ---------------------------------------------------

var ASTER_LST = LandsatLST.collection(
  satellite,
  date_start,
  date_end,
  ROI,
  use_ndvi
)
.select('LST')
.map(function(image) {

  return image
    .subtract(273.15)
    .rename('LST_Celsius')
    .copyProperties(image, ['system:time_start']);

});

print('ASTER-based LST collection:', ASTER_LST);


// ---------------------------------------------------
// 6. RETRIEVE LANDSAT COLLECTION 2 IMAGERY
// ---------------------------------------------------

var SR = ee.ImageCollection(
  'LANDSAT/' + sensor.id + '/C02/T1_L2'
)
.filterDate(date_start, date_end)
.filterBounds(ROI)
.map(maskLandsat);


var TOA = ee.ImageCollection(
  'LANDSAT/' + sensor.id + '/C02/T1_TOA'
)
.filterDate(date_start, date_end)
.filterBounds(ROI)
.map(maskLandsat)
.select([sensor.tir], ['Tb_K']);


// Combine surface reflectance and thermal observations
// using matching image identifiers.

var LandsatCollection = SR.combine(TOA, true);

print('Combined Landsat collection:', LandsatCollection);


// ---------------------------------------------------
// 7. LANDSAT-BASED EMISSIVITY AND LST ESTIMATION
// ---------------------------------------------------

function calculateLandsatLST(image) {

  // Apply Collection 2 surface reflectance scale factors.

  var red = image.select(sensor.red)
    .multiply(0.0000275)
    .add(-0.2);

  var nir = image.select(sensor.nir)
    .multiply(0.0000275)
    .add(-0.2);


  // Calculate Soil Adjusted Vegetation Index (SAVI).

  var denominator = nir.add(red).add(0.5);

  var SAVI = nir.subtract(red)
    .multiply(1.5)
    .divide(denominator)
    .updateMask(denominator.neq(0))
    .rename('SAVI');


  // Estimate Leaf Area Index (LAI).

  var LAI = SAVI.clamp(0.10, 0.688)
    .expression(
      '-log((0.69 - SAVI) / 0.59) / 0.91',
      {'SAVI': SAVI.clamp(0.10, 0.688)}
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


  // Retrieve thermal brightness temperature in Kelvin.

  var Tb = image.select('Tb_K');


  // Estimate emissivity-corrected LST in Celsius.

  var LST = image.expression(

    'Tb / (1 + ((0.00001122 * Tb / 0.01438) * log(em))) - 273.15',

    {
      'Tb': Tb,
      'em': emissivity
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


var Landsat_LST = LandsatCollection.map(
  calculateLandsatLST
);

print('Landsat-based LST collection:', Landsat_LST);


// ---------------------------------------------------
// 8. TEMPORAL AGGREGATION
// ---------------------------------------------------

function createComposite(collection) {

  if (compositeStatistic === 'mean') {
    return collection.mean();
  }

  if (compositeStatistic === 'median') {
    return collection.median();
  }

  throw new Error('Select mean or median.');

}


// Primary ASTER-based LST composite.

var LST1 = createComposite(ASTER_LST)
  .clip(ROI);


// Secondary Landsat-based LST composite.

var LST2 = createComposite(Landsat_LST)
  .clip(ROI);


// Fill missing ASTER-based LST pixels with
// corresponding Landsat-based composite values.

var CombinedLST = LST1
  .unmask(LST2, false)
  .clip(ROI)
  .rename('LST_Celsius')
  .float();

print('Combined LST:', CombinedLST);


// ---------------------------------------------------
// 9. VALID OBSERVATION COUNTS
// ---------------------------------------------------

var validCount = Landsat_LST
  .count()
  .clip(ROI);

print('Valid Landsat observations:', validCount);


// ---------------------------------------------------
// 10. CALCULATE REGIONAL MEAN LST
// ---------------------------------------------------

var meanLST = CombinedLST.reduceRegion({
  reducer: ee.Reducer.mean(),
  geometry: ROI,
  scale: exportScale,
  maxPixels: 1e10,
  tileScale: 4
});

print('Regional mean LST (°C):', meanLST);


// ---------------------------------------------------
// 11. VISUALIZATION PARAMETERS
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
  'ASTER-based LST',
  false
);

Map.addLayer(
  LST2,
  LSTVis,
  'Landsat-based LST',
  false
);

Map.addLayer(
  CombinedLST,
  LSTVis,
  'Combined LST (°C)'
);

Map.addLayer(
  validCount,
  {min: 0, max: 30},
  'Valid Observations',
  false
);


// ---------------------------------------------------
// 12. GENERATE REGIONAL MEAN LST TIME SERIES
// ---------------------------------------------------

var LSTchart = ui.Chart.image.series({

  imageCollection: Landsat_LST
    .sort('system:time_start'),

  region: ROI,

  reducer: ee.Reducer.mean(),

  scale: exportScale,

  xProperty: 'system:time_start'

})
.setSeriesNames(['Mean LST'])
.setChartType('ScatterChart')
.setOptions({

  title: 'Regional Mean Land Surface Temperature',

  hAxis: {
    title: 'Date',
    format: 'MMM yyyy'
  },

  vAxis: {
    title: 'Land Surface Temperature (°C)'
  },

  pointSize: 4,
  colors: ['d73027'],
  legend: {position: 'none'}

});

print(LSTchart);


// ---------------------------------------------------
// 13. EXPORT COMBINED LST
// ---------------------------------------------------

var exportName = 'Landsat_' + satellite
  + '_' + compositeStatistic + '_LST_'
  + date_start.replace(/-/g, '')
  + '_'
  + date_end.replace(/-/g, '');

Export.image.toDrive({

  image: CombinedLST,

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
