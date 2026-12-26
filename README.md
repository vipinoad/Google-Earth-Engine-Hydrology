# Google Earth Engine for Hydrological Applications

An open-source collection of Google Earth Engine (GEE)
scripts for hydrological analysis, remote sensing,
GIS and water resources assessment.

## Overview

This repository provides reusable computational
workflows for researchers, students and professionals
working in hydrology, environmental engineering,
water resources and Earth observation.

The scripts are designed to support reproducible
scientific research and can be adapted to different
geographical regions and analysis periods.

## Available Scripts

| Script | Dataset | Application |
|---|---|---|
| [MODIS_Annual_Evapotranspiration.js](MODIS_Annual_Evapotranspiration.js) | MOD16A2GF V6.1 | Annual evapotranspiration estimation |
| [Landsat_Land_Surface_Temperature.js](Landsat_Land_Surface_Temperature.js) | Landsat | Land surface temperature estimation |
| [Landsat_Mean_LST_Time_Series.js](Landsat_Mean_LST_Time_Series.js) | Landsat Collection 2 | Mean LST estimation, gap filling and time-series analysis |
| [Landsat_Mean_NDVI.js](Landsat_Mean_NDVI.js) | Landsat Collection 2 | Mean vegetation index estimation |
| [Landsat_Mean_NDWI.js](Landsat_Mean_NDWI.js) | Landsat Collection 2 | Mean water index estimation and surface water identification |
| Leaf Area Index (LAI) | Landsat 8/9 Collection 2 Level 2 | 30 m | SAVI-based LAI estimation, temporal mean, regional statistics and time series | [View Code](LAI_Mean_Landsat8_9.js) |

Additional scripts for hydrological and environmental
applications may be included in future updates.

## Annual Evapotranspiration Estimation

The evapotranspiration script estimates annual
cumulative evapotranspiration using the MODIS
MOD16A2GF Collection 6.1 dataset.

### Dataset Information

- Product: MODIS MOD16A2GF Collection 6.1
- Provider: NASA
- Spatial resolution: 500 m
- Temporal resolution: 8 days
- Output units: mm/year
- Platform: Google Earth Engine
- Output format: GeoTIFF

Dataset documentation:

https://developers.google.com/earth-engine/datasets/catalog/MODIS_061_MOD16A2GF

## Requirements

- Google Earth Engine account
- Internet connection
- User-defined region of interest
- Basic understanding of JavaScript and GIS

## How to Use

1. Open the Google Earth Engine Code Editor:
   https://code.earthengine.google.com/

2. Copy the relevant JavaScript script from
   this repository.

3. Paste the script into the Earth Engine Code Editor.

4. Define your region of interest by:
   - Drawing a polygon;
   - Specifying geographical coordinates; or
   - Importing a shapefile or Earth Engine asset.

5. Specify the required analysis year.

6. Customize the visualization and export settings
   if necessary.

7. Run the script.

8. Export the resulting data to Google Drive.

## Customizable Parameters

Users can modify the following parameters:

- Region of interest
- Analysis year
- Visualization range and colour palette
- Export spatial resolution
- Coordinate reference system
- Output filename and destination folder
- Annual temporal coverage requirements

## Scientific Considerations

The scripts are intended for research and educational
applications. Users should verify dataset availability,
quality flags, temporal coverage, spatial resolution
and suitability for their specific study area.

The evapotranspiration implementation applies the
documented MODIS scale factor and includes an optional
annual temporal coverage check. Additional quality
control may be required for specific applications.

## Research Applications

- Hydrological modelling
- Evapotranspiration estimation
- Water balance assessment
- Catchment-scale hydrological analysis
- Remote sensing and GIS
- Water resources management
- Environmental and climate change studies

## Author

**Vipin Kumar Oad**

Researcher in Hydrology and Water Resources Engineering

Gdańsk University of Technology, Poland

Research interests:
Hydrological modelling, groundwater flow modelling,
remote sensing, GIS, vadose zone processes,
groundwater recharge and water resources engineering.

Academic portfolio:
https://sites.google.com/view/vipinkoad

## Citation

If you use or adapt the scripts in this repository
for your research, please cite this repository and
acknowledge the relevant original data providers.

Dataset DOI:
https://doi.org/10.5067/MODIS/MOD16A2GF.061

## Contributions

Suggestions, improvements and scientific collaborations
are welcome. Users may report issues or recommend
improvements through GitHub.

## Acknowledgements

NASA for providing the MODIS satellite products and
Google Earth Engine for providing the cloud-based
geospatial analysis platform.

## Land Surface Temperature Estimation

The Landsat LST script estimates median land surface
temperature for a user-defined geographical region
and analysis period using the Statistical Mono-Window
(SMW) algorithm.

### Features

- User-defined region of interest
- Configurable Landsat satellite
- Customizable analysis period
- NDVI-based emissivity correction
- Median LST estimation
- Temperature conversion from Kelvin to Celsius
- Valid observation count
- GeoTIFF export

### Methodology and Attribution

The LST retrieval workflow utilizes the Google Earth
Engine module developed by Ermida et al. (2020).

Original repository:
https://github.com/sofiaermida/Landsat_SMW_LST

Reference:
https://doi.org/10.3390/rs12091471

## Mean LST and Time-Series Analysis

This script combines ASTER-based and Landsat-based
emissivity approaches to estimate land surface
temperature for user-defined geographical regions.

### Features

- Landsat Collection 2 imagery
- Cloud and radiometric quality masking
- SAVI and LAI estimation
- Surface emissivity correction
- Mean and median LST composites
- Gap filling using complementary LST estimates
- Regional mean LST estimation
- Temporal LST visualization
- GeoTIFF export

### Attribution

The research workflow is adapted from code credited
to Abdelrazek Elnashar and utilizes the SMW LST
retrieval module developed by Ermida et al. (2020).

https://orcid.org/0000-0001-8008-5670

https://doi.org/10.3390/rs12091471


## Associated Scientific Publication

The land surface temperature (LST) research workflows
in this repository include code associated with the
following peer-reviewed publication:

Oad, V. K., Szymkiewicz, A., Khan, N. A., Ashraf, S.,
Nawaz, R., Elnashar, A., Saad, S., & Qureshi, A. H. (2023).

Time series analysis and impact assessment of the
temperature changes on the vegetation and the water
availability: A case study of Bakun-Murum Catchment
Region in Malaysia.

Remote Sensing Applications: Society and Environment,
29, 100915.

DOI: https://doi.org/10.1016/j.rsase.2022.100915

### Research Code

- Original publication code: Historical implementation
  using Landsat Collection 1, preserved for reproducibility.

- Generalized implementation: Adapted for user-defined
  study areas using Landsat Collection 2.

The generalized implementation is not an exact numerical
reproduction of the published analysis.

### Algorithm Attribution

The Statistical Mono-Window LST retrieval algorithm uses
the open-source Google Earth Engine module developed by
Ermida et al. (2020).

https://doi.org/10.3390/rs12091471

The collaborative research workflow also acknowledges
the contributions of the co-authors of Oad et al. (2023),
including Abdelrazek Elnashar.

## Citation

If you use or adapt the publication-related research
scripts, please cite the original scientific publication
and the underlying LST retrieval methodology.

## Mean Normalized Difference Vegetation Index (NDVI)

This script calculates mean NDVI using Landsat
Collection 2 surface reflectance imagery for
user-defined geographical regions and analysis periods.

### Features

- Landsat 4, 5, 7, 8 and 9 support
- User-defined region of interest
- Customizable analysis period
- Surface reflectance scaling
- Optional cloud and radiometric quality masking
- Temporal mean NDVI estimation
- Regional mean NDVI calculation
- Valid observation counts
- GeoTIFF export

### Associated Publication

Oad et al. (2023).
Remote Sensing Applications: Society and Environment,
29, 100915.

https://doi.org/10.1016/j.rsase.2022.100915

## Mean Normalized Difference Water Index (NDWI)

This script calculates mean NDWI using Landsat
Collection 2 surface reflectance imagery for
user-defined geographical regions and analysis periods.

### Features

- Landsat 4, 5, 7, 8 and 9 support
- User-defined region of interest
- Customizable analysis period
- Surface reflectance scaling
- Optional cloud and radiometric quality masking
- Conventional NDWI calculation
- Optional original reversed-band implementation
- Temporal mean NDWI estimation
- Regional mean NDWI calculation
- Valid observation counts
- GeoTIFF export

### Scientific References

McFeeters (1996).
https://doi.org/10.1080/01431169608948714

Oad et al. (2023).
https://doi.org/10.1016/j.rsase.2022.100915

### Land Use and Land Cover (LULC) Classification

This script performs supervised land use and land cover
classification using Landsat 8 Collection 2 Level 2 surface
reflectance imagery in Google Earth Engine.

The workflow includes image preprocessing, cloud masking,
reference sample extraction, CART and Random Forest
classification, accuracy assessment, land-cover area
calculation, map visualization, and export of classified
imagery and area statistics.

Users can customize the study area, reference samples,
land-cover classes, acquisition dates, and classification
algorithm according to their research requirements.

### Leaf Area Index (LAI) Estimation

This script estimates Leaf Area Index (LAI) from Landsat 8
and Landsat 9 Collection 2 Level 2 surface reflectance imagery
using the Soil-Adjusted Vegetation Index (SAVI) and an empirical
SEBAL-based SAVI-LAI relationship.

The workflow includes cloud masking, surface reflectance scaling,
SAVI calculation, LAI estimation, temporal averaging, regional
statistics, time-series visualization, and GeoTIFF export.

Users can customize the study area, satellite, analysis period,
SAVI soil brightness adjustment factor, and maximum LAI value.
