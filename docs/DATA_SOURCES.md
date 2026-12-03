# Nutrition data sources

## USDA FoodData Central

All values come from **USDA FoodData Central, SR Legacy (April 2018 release)**, the final edition of the USDA National Nutrient Database for Standard Reference. It's public-domain data published by the U.S. Department of Agriculture, Agricultural Research Service: https://fdc.nal.usda.gov

`ai-service/app/data/usda_foods.json` holds the per-100 g values for the 40 foods used, keyed by FDC ID, extracted from the release's `food_nutrient.csv` using these nutrient IDs:

| Nutrient | USDA nutrient ID |
|---|---|
| Energy (kcal) | 1008 |
| Protein | 1003 |
| Carbohydrate, by difference | 1005 |
| Total lipid (fat) | 1004 |
| Fatty acids, total saturated | 1258 |
| Fiber, total dietary | 1079 |
| Sugars, total | 2000 |
| Sodium | 1093 |

Where USDA did not measure a nutrient for a food (sugars for firm tofu and dried rosemary), the file marks it `notMeasured` and it counts as 0.

## TENZA portions and stand-ins

Portions are TENZA's own assumptions for a 12-inch pizza, listed with notes in `ai-service/app/data/ingredients.json` and served at `/v1/catalog`. Where USDA has no exact match, a close food stands in, and the note says so:

| Menu item | USDA stand-in |
|---|---|
| Thin, regular, thick crust | Bread, Italian (174913): 170 / 280 / 380 g |
| Whole-wheat crust | Bread, whole-wheat, commercially prepared (172688): 280 g |
| Cauliflower crust | Typical recipe: cauliflower, egg, part-skim mozzarella, parmesan |
| Alfredo / Buffalo sauce | Cream, parmesan, butter / hot pepper sauce with butter |
| Berbere | Chili powder (171319); USDA has no berbere entry |
| Seasoned beef | 85% lean ground beef, pan-browned (174034) |
| Seasoned tofu | Firm tofu (172475) |
| Cherry tomatoes | Red tomatoes, raw (170457) |

## What this means

These are estimates for planning, not lab results. Actual values depend on the recipe, suppliers, portioning and baking. The site says so next to every figure.
