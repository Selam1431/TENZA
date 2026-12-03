import json

import pytest

from app.models import PizzaConfig, ToppingPick
from app.nutrition import analyze, size_factor, UnknownIngredient

TIBS = ["Seasoned Beef", "Red Onions", "Bell Peppers", "Mozzarella", "Rosemary", "Berbere"]
TSOM = ["Seasoned Tofu", "Lentils", "Chickpeas", "Spinach", "Mushrooms", "Red Onions", "Bell Peppers", "Cherry Tomatoes", "Basil"]


def pizza(toppings, crust="REGULAR", sauces=("MARINARA",), size="MEDIUM", extra=(), **kw):
    return PizzaConfig(size=size, crust=crust, sauces=list(sauces),
                       toppings=[ToppingPick(name=t, extra=t in extra) for t in toppings], **kw)


def by_hand(catalog, entries):
    """Independent calculation straight from usda_foods.json: [(fdcId, grams)] -> kcal, protein, fiber."""
    k = p = f = 0.0
    for fdc, grams in entries:
        v = catalog.foods[str(fdc)]["per100g"]
        k += v["kcal"] * grams / 100; p += v["protein_g"] * grams / 100; f += v["fiber_g"] * grams / 100
    return k, p, f


def test_values_are_computed_from_usda_portions(catalog):
    # Medium regular crust + marinara + tofu + lentils: crust 280 g bread, sauce 120 g, tofu 110 g, lentils 80 g
    r = analyze(pizza(["Seasoned Tofu", "Lentils"]), catalog)
    k, p, f = by_hand(catalog, [(174913, 280), (171192, 120), (172475, 110), (172421, 80)])
    assert r.whole.kcal == pytest.approx(k, abs=1)
    assert r.whole.protein_g == pytest.approx(p, abs=0.1)
    assert r.whole.fiber_g == pytest.approx(f, abs=0.1)
    assert r.slices == 8
    assert r.perServing.protein_g == pytest.approx(p / 8, abs=0.1)
    assert "1 slice (1/8 of a 12-inch pizza)" in r.servingDescription


def test_every_number_is_traceable_to_an_fdc_id(catalog):
    r = analyze(pizza(TIBS), catalog)
    for line in r.ingredients:
        assert line.sources and all(isinstance(s["fdcId"], int) for s in line.sources)
    assert "USDA FoodData Central" in r.dataSource
    assert "Not medical or allergen advice" in r.disclaimer


def test_all_eight_nutrients_are_reported(catalog):
    n = analyze(pizza(TIBS), catalog).perServing.model_dump()
    assert set(n) == {"kcal", "protein_g", "carbs_g", "fat_g", "saturated_fat_g", "fiber_g", "sugar_g", "sodium_mg"}
    assert all(v > 0 for v in n.values())


def test_sizes_scale_by_area_and_slices_change(catalog):
    med = analyze(pizza(TSOM, sauces=("OLIVE_OIL",)), catalog)
    large = analyze(pizza(TSOM, sauces=("OLIVE_OIL",), size="LARGE"), catalog)
    personal = analyze(pizza(TSOM, sauces=("OLIVE_OIL",), size="PERSONAL"), catalog)
    assert large.whole.kcal == pytest.approx(med.whole.kcal * size_factor("LARGE"), rel=0.01)
    assert personal.whole.kcal == pytest.approx(med.whole.kcal * size_factor("PERSONAL"), rel=0.01)
    assert (personal.slices, med.slices, large.slices) == (4, 8, 12)


def test_extra_doubles_the_portion(catalog):
    base = analyze(pizza(["Seasoned Tofu"]), catalog)
    extra = analyze(pizza(["Seasoned Tofu"], extra=("Seasoned Tofu",)), catalog)
    tofu_grams = next(l.grams for l in base.ingredients if l.name == "Seasoned Tofu")
    assert next(l.grams for l in extra.ingredients if l.name.startswith("Seasoned Tofu")) == 2 * tofu_grams
    assert extra.whole.protein_g > base.whole.protein_g


def test_whole_wheat_crust_adds_fiber(catalog):
    regular = analyze(pizza(TSOM, sauces=("OLIVE_OIL",)), catalog)
    wheat = analyze(pizza(TSOM, crust="WHOLE_WHEAT", sauces=("OLIVE_OIL",)), catalog)
    assert wheat.whole.fiber_g > regular.whole.fiber_g + 10


def test_tsom_garden_is_vegan_and_tibs_is_not(catalog):
    tsom = analyze(pizza(TSOM, sauces=("OLIVE_OIL",)), catalog)
    tibs = analyze(pizza(TIBS), catalog)
    assert tsom.dietary.vegan and tsom.dietary.vegetarian
    assert "soy" in tsom.dietary.contains
    assert not tibs.dietary.vegan and not tibs.dietary.vegetarian
    assert {"beef", "dairy", "gluten"} <= set(tibs.dietary.contains)


@pytest.mark.parametrize("change", [{"crust": "CAULIFLOWER"}, {"sauces": ["PESTO"]}, {"stuffedCrust": True}, {"sides": ["PARMESAN"]}])
def test_hidden_animal_ingredients_remove_the_vegan_flag(catalog, change):
    p = pizza(["Spinach"], sauces=("OLIVE_OIL",)).model_copy(update=change)
    assert analyze(p, catalog).dietary.vegan is False


def test_unknown_ingredients_are_rejected(catalog):
    with pytest.raises(UnknownIngredient):
        analyze(pizza(["Gold Leaf"]), catalog)


def test_catalog_is_consistent_with_usda_file(catalog):
    for key, item in catalog.items.items():
        assert item["components"], key
        for c in item["components"]:
            assert str(c["fdcId"]) in catalog.foods
            assert 0 < c["grams"] < 500
