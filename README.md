# Google Earth Engine for Hydrological Applications

A collection of reusable Google Earth Engine (GEE) JavaScript
scripts for hydrological analysis, remote sensing, geographic
information systems (GIS), environmental monitoring and water
resources assessment.

## Overview

This repository provides computational workflows for researchers,
students and professionals working in hydrology, water resources
engineering, environmental engineering and Earth observation.

The scripts are designed to support reproducible scientific
research and can be adapted to different geographical regions,
satellite datasets and analysis periods.

The repository includes generalized research scripts developed
or adapted for Google Earth Engine, together with historical
code associated with published scientific research.

## Available Scripts

| Application | Satellite Dataset | Spatial Resolution | Description | Script |
|---|---|---|---|---|
| Evapotranspiration (ET) | MODIS MOD16A2GF V6.1 | 500 m | Annual cumulative evapotranspiration estimation | [View Code](MODIS_Annual_Evapotranspiration.js) |
| Land Surface Temperature (LST) | Landsat | 30 m* | Median land surface temperature estimation using the Statistical Mono-Window algorithm | [View Code](Landsat_Land_Surface_Temperature.js) |
| Mean LST and Time-Series Analysis | Landsat Collection 2 | 30 m* | Mean and median LST, emissivity correction, gap filling and time-series analysis | [View Code](Landsat_Mean_LST_Time_Series.js) |
| Normalized Difference Vegetation Index (NDVI) | Landsat Collection 2 | 30 m | Temporal mean NDVI and vegetation monitoring | [View Code](Landsat_Mean_NDVI.js) |
| Normalized Difference Water Index (NDWI) | Landsat Collection 2 | 30 m | Temporal mean NDWI and surface water identification | [View Code](Landsat_Mean_NDWI.js) |
| Land Use and Land Cover (LULC) | Landsat 8 Collection 2 | 30 m | Supervised classification, accuracy assessment and land-cover area estimation | [View Code](LULC_Classification_Landsat8.js) |
| Leaf Area Index (LAI) | Landsat 8/9 Collection 2 | 30 m | SAVI-based LAI estimation, temporal averaging and time-series analysis | [View Code](LAI_Mean_Landsat8_9.js) |

*The 30 m LST resolution refers to the output pixel size.
The native thermal sensor resolution varies by Landsat mission.

Additional scripts for hydrological, environmental and
remote sensing applications may be included in future updates.

---

## 1. Annual Evapotranspiration (ET) Estimation

This script estimates annual cumulative evapotranspiration
using the MODIS MOD16A2GF Collection 6.1 satellite product.

The workflow aggregates evapotranspiration observations over
a user-defined calendar year and geographical region.

### Dataset Information

- Product: MODIS MOD16A2GF Collection 6.1
- Satellite: Terra
- Data provider: NASA
- Spatial resolution: 500 m
- Temporal resolution: 8-day composites
- Evapotranspiration scale factor: 0.1
- Annual output units: mm/year
- Output format: GeoTIFF

### Main Features

- User-defined region of interest
- Configurable analysis year
- Evapotranspiration scaling
- Annual cumulative ET calculation
- Optional temporal coverage assessment
- Map visualization
- GeoTIFF export

### Dataset Documentation

[MODIS MOD16A2GF Collection 6.1](https://developers.google.com/earth-engine/datasets/catalog/MODIS_061_MOD16A2GF)

Dataset DOI:

https://doi.org/10.5067/MODIS/MOD16A2GF.061

---

## 2. Land Surface Temperature (LST) Estimation

This script estimates land surface temperature using Landsat
satellite imagery and the Statistical Mono-Window (SMW)
algorithm.

The workflow generates median land surface temperature
composites for user-defined geographical regions and
analysis periods.

### Main Features

- User-defined region of interest
- Configurable Landsat satellite
- Customizable analysis period
- NDVI-based surface emissivity estimation
- Median LST calculation
- Temperature conversion from Kelvin to degrees Celsius
- Valid observation counts
- Map visualization
- GeoTIFF export

### Output

- Land surface temperature in degrees Celsius (°C)

### Methodology and Attribution

The LST retrieval workflow utilizes the Google Earth Engine
module developed by Ermida et al. (2020).

Original repository:

https://github.com/sofiaermida/Landsat_SMW_LST

Scientific reference:

Ermida, S. L., Soares, P., Mantas, V., Göttsche, F. M.,
& Trigo, I. F. (2020). Google Earth Engine Open-Source
Code for Land Surface Temperature Estimation from the
Landsat Series. Remote Sensing, 12(9), 1471.

https://doi.org/10.3390/rs12091471

---

## 3. Mean LST and Time-Series Analysis

This script combines ASTER-based and Landsat-based
surface emissivity approaches to estimate land surface
temperature for user-defined geographical regions.

The workflow supports the generation of spatial composites
and the assessment of temporal variations in land surface
temperature.

### Main Features

- Landsat Collection 2 imagery
- User-defined region of interest
- Configurable analysis period
- Cloud and radiometric quality masking
- Soil-Adjusted Vegetation Index (SAVI) estimation
- Leaf Area Index (LAI) estimation
- Surface emissivity correction
- Mean and median LST composites
- Gap filling using complementary LST estimates
- Regional mean LST estimation
- Temporal LST visualization
- GeoTIFF export

### Output

- Mean land surface temperature (°C)
- Median land surface temperature (°C)
- Regional LST time series

### Methodology and Attribution

The research workflow is adapted from code credited to
Abdelrazek Elnashar and utilizes the Statistical Mono-Window
LST retrieval module developed by Ermida et al. (2020).

Abdelrazek Elnashar:

https://orcid.org/0000-0001-8008-5670

Underlying LST methodology:

https://doi.org/10.3390/rs12091471

---

## 4. Normalized Difference Vegetation Index (NDVI)

This script calculates the Normalized Difference Vegetation
Index using Landsat Collection 2 surface reflectance imagery.

NDVI supports the assessment of vegetation greenness,
vegetation dynamics and environmental changes.

The index is calculated as:

**NDVI = (NIR − RED) / (NIR + RED)**

### Main Features

- Landsat 4, 5, 7, 8 and 9 support
- User-defined region of interest
- Customizable analysis period
- Surface reflectance scaling
- Optional cloud and radiometric quality masking
- Image-wise NDVI calculation
- Temporal mean NDVI estimation
- Regional mean NDVI calculation
- Valid observation counts
- Map visualization
- GeoTIFF export

### Output

- Mean NDVI (dimensionless)

The theoretical NDVI range is −1 to +1.

### Research Applications

- Vegetation monitoring
- Vegetation dynamics
- Agricultural monitoring
- Drought assessment
- Land degradation studies
- Climate and environmental change assessment

### Associated Publication

Oad et al. (2023).

Remote Sensing Applications: Society and Environment,
29, 100915.

https://doi.org/10.1016/j.rsase.2022.100915

---

## 5. Normalized Difference Water Index (NDWI)

This script calculates the Normalized Difference Water
Index using Landsat Collection 2 surface reflectance imagery.

The conventional McFeeters (1996) NDWI formulation is:

**NDWI = (GREEN − NIR) / (GREEN + NIR)**

An optional reversed-band implementation is also retained
for compatibility with the original research workflow.

The selected formulation should be considered when
interpreting the sign and magnitude of NDWI values.

### Main Features

- Landsat 4, 5, 7, 8 and 9 support
- User-defined region of interest
- Customizable analysis period
- Surface reflectance scaling
- Optional cloud and radiometric quality masking
- Conventional NDWI calculation
- Optional original reversed-band implementation
- Image-wise NDWI calculation
- Temporal mean NDWI estimation
- Regional mean NDWI calculation
- Valid observation counts
- Map visualization
- GeoTIFF export

### Output

- Mean NDWI (dimensionless)

The theoretical NDWI range is −1 to +1.

### Research Applications

- Surface water identification
- Reservoir monitoring
- Lake and wetland monitoring
- Surface water extent assessment
- Spatiotemporal water availability studies

NDWI indicates spectral characteristics associated
with surface water. It does not directly measure water
depth, water storage volume or groundwater availability.

### Scientific References

McFeeters, S. K. (1996). The use of the Normalized
Difference Water Index (NDWI) in the delineation of
open water features. International Journal of Remote
Sensing, 17(7), 1425–1432.

https://doi.org/10.1080/01431169608948714

Oad et al. (2023).

https://doi.org/10.1016/j.rsase.2022.100915

---

## 6. Land Use and Land Cover (LULC) Classification

This script performs supervised land use and land cover
classification using Landsat 8 Collection 2 Level 2
surface reflectance imagery.

The workflow supports two supervised machine learning
classification algorithms:

- Classification and Regression Tree (CART)
- Random Forest (RF)

### Example Land-Cover Classes

| Class ID | Land-Cover Class |
|---|---|
| 0 | Mangrove |
| 1 | Water |
| 2 | Other land cover |

The example reference samples represent a coastal
environment. Users can replace these samples and
extend the classification scheme according to their
study objectives.

### Main Features

- User-defined region of interest
- Configurable Landsat image selection
- Surface reflectance scaling
- Cloud and radiometric quality masking
- User-defined reference samples
- Spectral predictor extraction
- Class-wise training and validation sample division
- Configurable classification algorithm
- Classification accuracy assessment
- Land-cover area calculation
- Map legend and visualization
- GeoTIFF and CSV exports

### Accuracy Assessment

The script calculates the following validation metrics:

- Confusion matrix
- Overall accuracy
- Producer's accuracy
- User's (consumer's) accuracy
- Kappa coefficient

### Outputs

- Classified land-cover map
- Validation statistics in the Earth Engine console
- Mapped land-cover area in square kilometres (km²)
- Land-cover area statistics as CSV

### Scientific Considerations

The supplied reference points are intended to demonstrate
the classification workflow.

For research applications, users should collect sufficient
representative reference samples and use an appropriate
independent validation design.

Mapped pixel areas should not be interpreted as statistically
bias-adjusted land-cover area estimates.

### Scientific References

Breiman, L., Friedman, J. H., Olshen, R. A.,
& Stone, C. J. (1984). Classification and Regression Trees.
Wadsworth.

Breiman, L. (2001). Random forests.
Machine Learning, 45, 5–32.

https://doi.org/10.1023/A:1010933404324

Olofsson, P., Foody, G. M., Herold, M., Stehman, S. V.,
Woodcock, C. E., & Wulder, M. A. (2014).
Good practices for estimating area and assessing accuracy
of land change. Remote Sensing of Environment, 148, 42–57.

https://doi.org/10.1016/j.rse.2014.02.015

---

## 7. Leaf Area Index (LAI) Estimation

This script estimates Leaf Area Index from Landsat 8 and
Landsat 9 Collection 2 Level 2 surface reflectance imagery
using the Soil-Adjusted Vegetation Index (SAVI) and an
empirical SEBAL-based SAVI-LAI relationship.

### Methodology

The Soil-Adjusted Vegetation Index is calculated as:

**SAVI = (1 + L) × (NIR − RED) / (NIR + RED + L)**

where L represents the soil brightness adjustment factor.

The empirical Leaf Area Index relationship is:

**LAI = −ln((0.69 − SAVI) / 0.59) / 0.91**

The SAVI adjustment factor and maximum LAI value are
configurable parameters.

### Main Features

- Landsat 8 and Landsat 9 support
- Combined Landsat 8 and Landsat 9 image collections
- User-defined region of interest
- Customizable analysis period
- Cloud and radiometric quality masking
- Surface reflectance scaling
- SAVI calculation
- Image-wise LAI estimation
- Temporal mean SAVI and LAI
- Regional LAI statistics
- Valid observation counts
- LAI time-series visualization
- GeoTIFF export

### Outputs

- Mean SAVI (dimensionless)
- Mean LAI (m²/m²)
- Regional mean LAI time series
- Number of valid observations

### Research Applications

- Vegetation monitoring
- Agricultural water management
- Canopy characterization
- Evapotranspiration modelling
- Ecohydrological modelling
- Land surface process assessment

### Scientific Considerations

The SAVI-LAI relationship is empirical and may require
local calibration for different vegetation types and
environmental conditions.

The SAVI adjustment factor should be selected consistently
with the intended empirical formulation or local calibration.

### Scientific References

Huete, A. R. (1988). A soil-adjusted vegetation index
(SAVI). Remote Sensing of Environment, 25(3), 295–309.

https://doi.org/10.1016/0034-4257(88)90106-X

Waters, R., Allen, R., Bastiaanssen, W., Tasumi, M.,
& Trezza, R. (2002). SEBAL: Surface Energy Balance
Algorithms for Land, Idaho Implementation, Advanced
Training and Users Manual.

[SEBAL Training Manual](https://posmet.ufv.br/wp-content/uploads/2017/04/MET-479-Waters-et-al-SEBAL.pdf)

---

## Satellite Data Sources

The scripts utilize publicly available satellite products
accessible through Google Earth Engine.

| Dataset | Provider | Documentation |
|---|---|---|
| MODIS MOD16A2GF Collection 6.1 | NASA | [Dataset](https://developers.google.com/earth-engine/datasets/catalog/MODIS_061_MOD16A2GF) |
| Landsat 4 Collection 2 Level 2 | USGS | [Dataset](https://developers.google.com/earth-engine/datasets/catalog/LANDSAT_LT04_C02_T1_L2) |
| Landsat 5 Collection 2 Level 2 | USGS | [Dataset](https://developers.google.com/earth-engine/datasets/catalog/LANDSAT_LT05_C02_T1_L2) |
| Landsat 7 Collection 2 Level 2 | USGS | [Dataset](https://developers.google.com/earth-engine/datasets/catalog/LANDSAT_LE07_C02_T1_L2) |
| Landsat 8 Collection 2 Level 2 | USGS | [Dataset](https://developers.google.com/earth-engine/datasets/catalog/LANDSAT_LC08_C02_T1_L2) |
| Landsat 9 Collection 2 Level 2 | USGS | [Dataset](https://developers.google.com/earth-engine/datasets/catalog/LANDSAT_LC09_C02_T1_L2) |

For additional satellite datasets, visit the
[Google Earth Engine Data Catalog](https://developers.google.com/earth-engine/datasets).

---

## Requirements

- Google Earth Engine account and configured project
- Internet connection
- Access to the Google Earth Engine Code Editor
- User-defined geographical region of interest
- Reference samples for supervised LULC classification
- Basic understanding of JavaScript and GIS
- Google Drive access for exporting results

No local software installation is required to execute
the JavaScript scripts in the Earth Engine Code Editor.

Some scripts may require access to external Earth Engine
modules or user-defined assets.

---

## How to Use

1. Open the Google Earth Engine Code Editor:

   https://code.earthengine.google.com/

2. Select the relevant JavaScript script from
   this repository.

3. Copy the script into the Earth Engine Code Editor.

4. Define the region of interest by:

   - Drawing a point, polygon or rectangle;
   - Specifying geographical coordinates; or
   - Importing a shapefile or Earth Engine asset.

5. Modify the required analysis parameters:

   - Start and end dates;
   - Analysis year;
   - Satellite dataset;
   - Classification algorithm, where applicable;
   - Reference samples, where applicable.

6. Customize visualization and export settings
   if necessary.

7. Run the script.

8. Inspect the results in the Earth Engine map
   and console.

9. Review the available export tasks in the
   Earth Engine Tasks tab.

10. Run the required export tasks to save
    results to Google Drive.

---

## Customizable Parameters

Depending on the selected script, users can modify:

- Region of interest
- Analysis year
- Start and end dates
- Satellite dataset
- Cloud and quality masking settings
- Vegetation index formulation
- Surface emissivity approach
- SAVI soil brightness adjustment factor
- Maximum LAI value
- Land-cover classes
- Reference training and validation samples
- Classification algorithm
- Training and validation proportions
- Random seed
- Visualization ranges and colour palettes
- Export spatial resolution
- Coordinate reference system
- Output filename and destination folder

Users should consult the comments provided within
each script before modifying scientific parameters.

---

## Scientific Considerations

The scripts are intended for research and educational
applications.

Users should evaluate the following considerations
before applying any workflow:

- Satellite dataset availability
- Temporal coverage and acquisition dates
- Cloud contamination and quality flags
- Surface reflectance and temperature scaling
- Native spatial resolution and export resolution
- Sensor-specific characteristics
- Spatial and temporal representativeness
- Empirical model assumptions
- Local calibration requirements
- Independent validation and uncertainty assessment

Earth Engine date filtering uses an inclusive start date
and an exclusive end date.

Increasing the output spatial resolution does not increase
the native spatial detail of the satellite observations.

The evapotranspiration workflow should be applied to periods
with sufficient temporal coverage, particularly when
estimating annual cumulative evapotranspiration.

Land surface temperature represents the temperature of
the land surface and should not be interpreted directly
as near-surface air temperature.

Vegetation and water indices are spectral indicators
rather than direct measurements of vegetation biomass,
water storage or hydrological fluxes.

Temporal mean composites represent averages of available
valid observations. The number of observations may vary
across the study area.

Additional quality control, uncertainty analysis and
validation may be required for publication-quality
scientific research.

---

## Research Applications

The scripts may support research in the following areas:

### Hydrology and Water Resources

- Evapotranspiration estimation
- Catchment-scale hydrological assessment
- Water balance analysis
- Surface water monitoring
- Reservoir and wetland assessment
- Hydrological model parameterization

### Agriculture and Ecohydrology

- Vegetation condition assessment
- Leaf Area Index estimation
- Agricultural water management
- Vegetation and water interactions
- Drought and ecosystem monitoring

### Remote Sensing and GIS

- Land surface temperature retrieval
- Land use and land cover classification
- Satellite image preprocessing
- Spectral vegetation and water indices
- Spatiotemporal environmental analysis

### Climate and Environmental Studies

- Land surface temperature variability
- Vegetation dynamics
- Environmental change assessment
- Land-cover monitoring
- Climate-related environmental studies

---

## Associated Scientific Publication

Selected land surface temperature, NDVI and NDWI research
workflows in this repository are associated with the
following peer-reviewed publication:

Oad, V. K., Szymkiewicz, A., Khan, N. A., Ashraf, S.,
Nawaz, R., Elnashar, A., Saad, S., & Qureshi, A. H. (2023).

**Time series analysis and impact assessment of the
temperature changes on the vegetation and the water
availability: A case study of Bakun-Murum Catchment
Region in Malaysia.**

Remote Sensing Applications: Society and Environment,
29, 100915.

https://doi.org/10.1016/j.rsase.2022.100915

### Original Publication Codes

Historical research implementations associated with
the publication are maintained separately from the
generalized research scripts.

[Publication Codes Branch](https://github.com/vipinoad/Google-Earth-Engine-Hydrology/tree/Publication_Codes)

These implementations are retained to document the
original research methodology.

Some historical scripts use Landsat Collection 1
datasets that are no longer available in the current
Earth Engine Data Catalog.

### Generalized Research Codes

The generalized implementations have been adapted to
support user-defined study areas and updated datasets,
including Landsat Collection 2.

These implementations may include modifications to
data preprocessing, quality masking, numerical
calculations and parameter selection.

Consequently, the generalized implementations should
not be considered exact numerical reproductions of
the original published analysis.

The ET, LULC and LAI scripts are provided as additional
general-purpose research workflows. Their inclusion
does not imply that these analyses were part of the
associated publication.

---

## Citation

If you use or adapt scripts from this repository
in academic research, please acknowledge the
repository and the relevant original data providers,
methods and scientific publications.

### Repository Citation

Oad, V. K. Google Earth Engine for Hydrological
Applications. GitHub repository.

https://github.com/vipinoad/Google-Earth-Engine-Hydrology

For reproducibility, users are encouraged to record
the specific repository release or commit identifier
used in their analysis.

### BibTeX

```bibtex
@misc{oad_gee_hydrology,
  author = {Oad, Vipin Kumar},
  title = {Google Earth Engine for Hydrological Applications},
  howpublished = {GitHub repository},
  url = {https://github.com/vipinoad/Google-Earth-Engine-Hydrology},
  note = {Collection of Google Earth Engine research scripts}
}
```

### Associated Publication Citation

```bibtex
@article{oad2023temperature,
  author = {Oad, Vipin Kumar and Szymkiewicz, Adam
            and Khan, Nabeel Ali and Ashraf, Shahzad
            and Nawaz, Rab and Elnashar, Abdelrazek
            and Saad, Syed and Qureshi, Abdul Hannan},
  title = {Time series analysis and impact assessment
           of the temperature changes on the vegetation
           and the water availability: A case study of
           Bakun-Murum Catchment Region in Malaysia},
  journal = {Remote Sensing Applications: Society
             and Environment},
  year = {2023},
  volume = {29},
  pages = {100915},
  doi = {10.1016/j.rsase.2022.100915}
}
```

For publication-related LST workflows, users should
also cite the underlying LST methodology developed
by Ermida et al. (2020).

---

## Author and Repository Maintainer

**Vipin Kumar Oad**

Researcher in Hydrology and Water Resources Engineering

Gdańsk University of Technology, Poland

### Research Interests

- Hydrological modelling
- Groundwater flow modelling
- Vadose zone processes
- Soil-water interactions
- Groundwater recharge
- Evapotranspiration
- Remote sensing and GIS
- Water resources engineering
- Environmental modelling

### Academic Portfolio

https://sites.google.com/view/vipinkoad

### GitHub

https://github.com/vipinoad

---

## Acknowledgements

The repository acknowledges the following organizations,
researchers and scientific contributions:

- NASA for providing MODIS satellite products.
- The United States Geological Survey (USGS) for
  providing Landsat satellite products.
- Google Earth Engine for providing the cloud-based
  geospatial analysis platform.
- Ermida et al. for developing the Landsat Statistical
  Mono-Window LST retrieval module.
- Abdelrazek Elnashar for the research code contributions
  acknowledged in the LST workflow.
- The co-authors of Oad et al. (2023) for their
  contributions to the collaborative research.
- The researchers who developed the underlying
  remote sensing algorithms and empirical relationships
  implemented in the scripts.

---

## Contributions

Suggestions, methodological improvements, bug reports
and scientific collaborations are welcome.

Users may contribute by reporting issues, identifying
coding errors, recommending improvements or submitting
pull requests through GitHub.

[Report an Issue](https://github.com/vipinoad/Google-Earth-Engine-Hydrology/issues)

---

## Disclaimer

The scripts are provided for research and educational
purposes.

Users are responsible for evaluating the suitability
of the datasets, algorithms, assumptions and outputs
for their intended applications.

The scripts are provided without guarantees regarding
their accuracy, completeness or suitability for
specific geographical or environmental conditions.

Google Earth Engine datasets, external modules and
application programming interfaces may change over time.

Users should consult the relevant official documentation
and scientific literature before applying the workflows
to operational or published research.

Any reuse or redistribution should comply with the
applicable repository licence, third-party code licences
and satellite data usage terms.
