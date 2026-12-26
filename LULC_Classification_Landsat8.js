/**************************************************************
 * LAND USE AND LAND COVER (LULC) CLASSIFICATION
 * Using Landsat 8 Surface Reflectance and Google Earth Engine
 *
 * Author: Vipin Kumar Oad
 *
 * Classification methods:
 *   1. Classification and Regression Tree (CART)
 *   2. Random Forest (RF)
 *
 * Example land-cover classes:
 *   0 = Mangrove
 *   1 = Water
 *   2 = Other land cover
 *
 * Spatial resolution: 30 m
 *
 * Outputs:
 *   - Classified land-cover map
 *   - Validation confusion matrix
 *   - Overall accuracy
 *   - Producer's accuracy
 *   - Consumer's (user's) accuracy
 *   - Kappa coefficient
 *   - Mapped area by land-cover class (km²)
 *   - GeoTIFF and CSV exports
 *
 * Users can modify the study area, reference samples,
 * acquisition dates and classification algorithm.
 **************************************************************/


// ============================================================
// 1. USER-DEFINED PARAMETERS
// ============================================================

var startDate = '2020-01-01';
var endDate = '2020-02-01';

// Available algorithms: 'CART' or 'RF'
var algorithm = 'CART';

// Number of trees for Random Forest
var numberOfTrees = 100;

// Training fraction
var trainingFraction = 0.8;

// Random seed for reproducibility
var randomSeed = 42;

// Spatial resolution in metres
var scale = 30;

// Landsat 8 scene used in the original example.
// Set to null to automatically select the least cloudy scene.
var sceneID = 'LC08_152043_20200119';

// Land-cover class codes
var classCodes = [0, 1, 2];

// Land-cover class names
var classNames = ['Mangrove', 'Water', 'Other'];


// ============================================================
// 2. REFERENCE SAMPLES
// ============================================================

// Replace these example coordinates with reference points
// collected for your own study area.
//
// Coordinate format: [longitude, latitude]


// Class 0: Mangrove

var mangroveCoordinates = [
  [66.93615755096597, 24.83545218795604],
  [66.89787376773624, 24.851455760187616],
  [66.97005737674503, 24.857141074098067],
  [67.00009811771183, 24.830347720637135],
  [66.91375244510441, 24.849197138303914],
  [66.87839020145206, 24.865318122107436],
  [66.92938007629145, 24.83339396822681],
  [66.92311443603266, 24.852320804273422],
  [66.92234195983637, 24.855903336245607],
  [67.0165938615478, 24.83586430937511]
];


// Class 1: Water

var waterCoordinates = [
  [66.97014480413897, 24.815622069852896],
  [66.94554135438248, 24.861472637558037],
  [66.90590254432102, 24.855773941255116],
  [66.8836723960056, 24.865820063949087],
  [67.01010100013157, 24.827071801884145],
  [66.97921406665111, 24.8368998515407],
  [66.95303570666576, 24.841768003544512],
  [66.92196499743724, 24.83767876872761],
  [66.95781998126324, 24.80352878436691],
  [66.89769908613151, 24.855461495199105]
];


// Class 2: Other land cover

var otherCoordinates = [
  [66.8947808427233, 24.869245536520946],
  [66.86525508588737, 24.867376604026607],
  [66.91881343549674, 24.86293777610981],
  [66.99743434614128, 24.82588003875455],
  [67.01116725629753, 24.83366968338417],
  [66.97451755231803, 24.794872398671906],
  [66.965505330028, 24.807494535050818],
  [66.92094095217433, 24.843384688605255],
  [66.90849550234523, 24.85241935316877],
  [66.85716875063625, 24.863556005735198]
];


// Convert coordinates into feature collections

function createReferencePoints(coordinates, classCode) {

  return ee.FeatureCollection(
    coordinates.map(function(coords, index) {

      return ee.Feature(
        ee.Geometry.Point(coords),
        {
          landcover: classCode,
          sample_id: classCode + '_' + index
        }
      );

    })
  );

}


var Mangrove = createReferencePoints(
  mangroveCoordinates, 0
);

var Water = createReferencePoints(
  waterCoordinates, 1
);

var Other = createReferencePoints(
  otherCoordinates, 2
);


// Merge all reference samples

var referencePoints = Mangrove
  .merge(Water)
  .merge(Other);

print('Reference points:', referencePoints);

print(
  'Reference samples per class:',
  referencePoints.aggregate_histogram('landcover')
);


// ============================================================
// 3. DEFINE REGION OF INTEREST (ROI)
// ============================================================

// Option 1: Example region generated from reference points.
// This is an example boundary, not the original Sandspit boundary.

var ROI = referencePoints.geometry()
  .bounds()
  .buffer(1000)
  .bounds();


// Option 2: Use an uploaded shapefile or Earth Engine asset.

// var ROI = ee.FeatureCollection(
//   'projects/YOUR_PROJECT/assets/YOUR_STUDY_AREA'
// ).geometry();


// Option 3: Draw a geometry in the Earth Engine Code Editor.

// var ROI = geometry;


Map.centerObject(ROI, 12);


// ============================================================
// 4. LOAD LANDSAT 8 COLLECTION 2 LEVEL 2
// ============================================================

var collectionID = 'LANDSAT/LC08/C02/T1_L2';

var collection = ee.ImageCollection(collectionID)
  .filterBounds(ROI)
  .filterDate(startDate, endDate)
  .sort('CLOUD_COVER');


// Select a specific image or the least cloudy available image

var rawImage;

if (sceneID !== null) {

  rawImage = ee.Image(
    collectionID + '/' + sceneID
  );

} else {

  if (collection.size().getInfo() === 0) {
    throw new Error(
      'No Landsat images found. Change the dates or study area.'
    );
  }

  rawImage = ee.Image(collection.first());

}


print('Selected Landsat image:', rawImage);

print(
  'Acquisition date:',
  ee.Date(rawImage.get('system:time_start'))
    .format('YYYY-MM-dd')
);

print('Scene cloud cover:', rawImage.get('CLOUD_COVER'));


// ============================================================
// 5. CLOUD MASKING AND REFLECTANCE SCALING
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

  // Apply Landsat Collection 2 surface reflectance scaling.

  var opticalBands = image.select('SR_B[2-7]')
    .multiply(0.0000275)
    .add(-0.2);

  return opticalBands
    .updateMask(cloudMask)
    .updateMask(saturationMask)
    .copyProperties(image, ['system:time_start']);

}


// Apply preprocessing

var image = preprocessLandsat(rawImage)
  .clip(ROI);


// Use the source image's coordinate reference system

var analysisCRS = rawImage.select('SR_B2')
  .projection()
  .crs()
  .getInfo();


// ============================================================
// 6. IMAGE VISUALIZATION
// ============================================================

var falseColorVis = {
  bands: ['SR_B5', 'SR_B4', 'SR_B2'],
  min: 0,
  max: 0.5,
  gamma: [0.95, 1.1, 1]
};


var trueColorVis = {
  bands: ['SR_B4', 'SR_B3', 'SR_B2'],
  min: 0,
  max: 0.3
};


Map.addLayer(
  image,
  trueColorVis,
  'Landsat 8 - True Color',
  false
);

Map.addLayer(
  image,
  falseColorVis,
  'Landsat 8 - False Color'
);


// ============================================================
// 7. DEFINE PREDICTOR BANDS
// ============================================================

// Blue, Green, Red, NIR, SWIR1 and SWIR2

var predictionBands = [
  'SR_B2',
  'SR_B3',
  'SR_B4',
  'SR_B5',
  'SR_B6',
  'SR_B7'
];


// ============================================================
// 8. EXTRACT SPECTRAL VALUES AT REFERENCE POINTS
// ============================================================

var samples = image.select(predictionBands)
  .sampleRegions({
    collection: referencePoints.filterBounds(ROI),
    properties: ['landcover', 'sample_id'],
    scale: scale,
    geometries: true
  })
  .randomColumn('random', randomSeed);


print('Available spectral samples:', samples);

print(
  'Valid samples per class:',
  samples.aggregate_histogram('landcover')
);


// ============================================================
// 9. TRAINING AND VALIDATION SPLIT
// ============================================================

// Split each land-cover class separately to ensure that
// all classes are represented in both datasets.

var trainingSamples = ee.FeatureCollection([]);

var validationSamples = ee.FeatureCollection([]);

var sampleCounts = samples
  .aggregate_histogram('landcover')
  .getInfo();


classCodes.forEach(function(classCode) {

  var classSamples = samples
    .filter(ee.Filter.eq('landcover', classCode))
    .sort('random');

  var count = sampleCounts[String(classCode)] || 0;

  if (count < 2) {

    throw new Error(
      'Class ' + classCode +
      ' has insufficient valid reference samples.'
    );

  }

  var trainingCount = Math.max(
    1,
    Math.min(
      count - 1,
      Math.floor(count * trainingFraction)
    )
  );

  var sampleList = classSamples.toList(count);

  var classTraining = ee.FeatureCollection(
    sampleList.slice(0, trainingCount)
  );

  var classValidation = ee.FeatureCollection(
    sampleList.slice(trainingCount)
  );

  trainingSamples = trainingSamples.merge(
    classTraining
  );

  validationSamples = validationSamples.merge(
    classValidation
  );

});


print('Training samples:', trainingSamples);
print('Validation samples:', validationSamples);

print('Number of training samples:', trainingSamples.size());

print(
  'Number of validation samples:',
  validationSamples.size()
);

print(
  'Training samples per class:',
  trainingSamples.aggregate_histogram('landcover')
);

print(
  'Validation samples per class:',
  validationSamples.aggregate_histogram('landcover')
);


// ============================================================
// 10. TRAIN THE CLASSIFIER
// ============================================================

var classifier;

if (algorithm === 'RF') {

  classifier = ee.Classifier.smileRandomForest({
    numberOfTrees: numberOfTrees,
    seed: randomSeed
  });

} else if (algorithm === 'CART') {

  classifier = ee.Classifier.smileCart();

} else {

  throw new Error(
    'Select CART or RF as the classification algorithm.'
  );

}


// Train the selected classification model

classifier = classifier.train({
  features: trainingSamples,
  classProperty: 'landcover',
  inputProperties: predictionBands
});


print('Classification algorithm:', algorithm);

print('Classifier information:', classifier.explain());


// ============================================================
// 11. CLASSIFY LANDSAT IMAGE
// ============================================================

var classified = image.select(predictionBands)
  .classify(classifier)
  .rename('landcover')
  .toByte()
  .clip(ROI);


// Land-cover visualization colours

var lulcPalette = [
  '0cd62e',  // Mangrove
  '3108d6',  // Water
  'd1b7c4'   // Other
];


var lulcVis = {
  min: 0,
  max: 2,
  palette: lulcPalette
};


Map.addLayer(
  classified,
  lulcVis,
  'LULC Classification - ' + algorithm
);


// ============================================================
// 12. CLASSIFICATION ACCURACY ASSESSMENT
// ============================================================

var validated = validationSamples.classify(
  classifier
);


// Confusion matrix

var confusionMatrix = validated.errorMatrix(
  'landcover',
  'classification',
  classCodes
);


print('Class order:', classNames);

print(
  'Validation confusion matrix:',
  confusionMatrix
);

print(
  'Overall accuracy:',
  confusionMatrix.accuracy()
);

print(
  'Overall accuracy (%):',
  confusionMatrix.accuracy().multiply(100)
);

print(
  'Consumer accuracy:',
  confusionMatrix.consumersAccuracy()
);

print(
  'Producer accuracy:',
  confusionMatrix.producersAccuracy()
);

print(
  'Kappa coefficient:',
  confusionMatrix.kappa()
);


// ============================================================
// 13. CALCULATE LAND-COVER AREA (km²)
// ============================================================

// Convert pixel area from square metres to square kilometres

var pixelArea = ee.Image.pixelArea()
  .divide(1e6)
  .rename('area_km2');


// Combine pixel area and classification

var areaImage = pixelArea.addBands(classified);


// Calculate mapped area for each land-cover class

var areaStatistics = areaImage.reduceRegion({

  reducer: ee.Reducer.sum().group({
    groupField: 1,
    groupName: 'landcover'
  }),

  geometry: ROI,
  scale: scale,
  crs: analysisCRS,
  maxPixels: 1e13,
  tileScale: 4

});


print('Mapped area per class (km²):', areaStatistics);


// Convert the area statistics into a feature collection

var classNameList = ee.List(classNames);

var areaTable = ee.FeatureCollection(
  ee.List(areaStatistics.get('groups'))
    .map(function(item) {

      item = ee.Dictionary(item);

      var classCode = ee.Number(
        item.get('landcover')
      ).toInt();

      return ee.Feature(null, {
        landcover: classCode,
        class_name: classNameList.get(classCode),
        area_km2: item.get('sum')
      });

    })
);


print('Land-cover area table:', areaTable);

print(
  'Total successfully classified area (km²):',
  areaTable.aggregate_sum('area_km2')
);

print(
  'Total study area (km²):',
  ROI.area(1).divide(1e6)
);


// ============================================================
// 14. DISPLAY LAND-COVER AREA CHART
// ============================================================

var areaChart = ui.Chart.feature.byFeature(
  areaTable,
  'class_name',
  ['area_km2']
)
.setChartType('ColumnChart')
.setOptions({
  title: 'Mapped Land-Cover Area',
  hAxis: {
    title: 'Land-cover class'
  },
  vAxis: {
    title: 'Area (km²)',
    minValue: 0
  },
  legend: {
    position: 'none'
  },
  colors: ['2e7d32']
});


print(areaChart);


// ============================================================
// 15. DISPLAY MAP LEGEND
// ============================================================

var legend = ui.Panel({
  style: {
    position: 'bottom-left',
    padding: '8px 15px'
  }
});


legend.add(ui.Label({
  value: 'Land-Cover Classes',
  style: {
    fontWeight: 'bold',
    fontSize: '14px'
  }
}));


function createLegendRow(color, name) {

  var colorBox = ui.Label({
    style: {
      backgroundColor: '#' + color,
      padding: '8px',
      margin: '0 8px 4px 0'
    }
  });

  var description = ui.Label({
    value: name,
    style: {
      margin: '0 0 4px 0'
    }
  });

  return ui.Panel({
    widgets: [colorBox, description],
    layout: ui.Panel.Layout.Flow('horizontal')
  });

}


for (var i = 0; i < classNames.length; i++) {

  legend.add(
    createLegendRow(lulcPalette[i], classNames[i])
  );

}


Map.add(legend);


// ============================================================
// 16. EXPORT CLASSIFIED MAP TO GOOGLE DRIVE
// ============================================================

Export.image.toDrive({

  image: classified,
  description: 'LULC_Landsat8_' + algorithm,
  folder: 'GEE_LULC',
  fileNamePrefix: 'LULC_Landsat8_' + algorithm,
  region: ROI,
  scale: scale,
  crs: analysisCRS,
  maxPixels: 1e13,
  fileFormat: 'GeoTIFF'

});


// ============================================================
// 17. EXPORT LAND-COVER AREA STATISTICS
// ============================================================

Export.table.toDrive({

  collection: areaTable,
  description: 'LULC_Area_Statistics_' + algorithm,
  folder: 'GEE_LULC',
  fileFormat: 'CSV',
  selectors: [
    'landcover',
    'class_name',
    'area_km2'
  ]

});


// ============================================================
// END OF SCRIPT
// ============================================================

