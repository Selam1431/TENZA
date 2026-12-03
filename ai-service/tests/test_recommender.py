from app.models import Goal, RecommendationRequest
from app.nutrition import analyze
from app.recommender import SIGNATURE_CORE, Recommender


def recs(menu, catalog, **kw):
    return Recommender(menu, catalog).recommend(RecommendationRequest(**kw))


def test_every_recommendation_uses_only_real_menu_items(menu, catalog):
    for goals in (["HIGH_PROTEIN"], ["HIGH_FIBER"], ["LOWER_CALORIE"], ["BALANCED"], ["PROTEIN_MODERATE_CALORIE"],
                  ["VEGAN", "HIGH_PROTEIN"], ["PLANT_BASED"]):
        out = recs(menu, catalog, goals=goals)
        assert out, goals
        for r in out:
            assert menu.is_valid(r.pizza), (goals, r.pizza)
            # The numbers in a recommendation are exactly what the calculator produces
            assert r.perServing == analyze(r.pizza, catalog).perServing


def test_high_protein_high_fiber_vegan_matches_the_brief(menu, catalog):
    out = recs(menu, catalog, goals=["VEGAN", "HIGH_PROTEIN", "HIGH_FIBER"])
    assert all(r.dietary.vegan for r in out)
    top = out[0]
    names = {t.name for t in top.pizza.toppings}
    assert {"Seasoned Tofu", "Lentils", "Chickpeas"} <= names
    assert top.pizza.crust == "WHOLE_WHEAT"
    tsom = analyze(menu.signature_pizza("TSOM_GARDEN"), catalog).perServing
    assert top.perServing.protein_g > tsom.protein_g and top.perServing.fiber_g > tsom.fiber_g


def test_plant_based_excludes_meat_and_fish(menu, catalog):
    for r in recs(menu, catalog, goals=["PLANT_BASED", "HIGH_PROTEIN"]):
        assert r.dietary.vegetarian


def test_avoided_ingredients_never_appear(menu, catalog):
    for r in recs(menu, catalog, goals=["HIGH_PROTEIN"], avoidIngredients=["chicken", "Seasoned Beef"]):
        assert not {"Chicken", "Seasoned Beef"} & {t.name for t in r.pizza.toppings}


def test_custom_calorie_limit_is_respected_when_possible(menu, catalog):
    for r in recs(menu, catalog, goals=["HIGH_PROTEIN"], maxCaloriesPerSlice=200):
        assert r.perServing.kcal <= 200


def test_signature_variations_keep_their_identity(menu, catalog):
    for goals in (["LOWER_CALORIE"], ["BALANCED"], ["HIGH_PROTEIN"]):
        for r in recs(menu, catalog, goals=goals):
            if r.kind == "variation" and r.pizza.signatureType:
                names = {t.name for t in r.pizza.toppings}
                assert SIGNATURE_CORE[r.pizza.signatureType] <= names
                if r.pizza.signatureType == "TSOM_GARDEN":
                    assert r.dietary.vegan


def test_explanations_quote_calculated_numbers(menu, catalog):
    r = recs(menu, catalog, goals=["HIGH_FIBER"])[0]
    assert f"{r.perServing.fiber_g:g} g fiber" in r.explanation
    if r.deltaPerServing:
        assert f"{r.deltaPerServing.fiber_g:+g} g fiber" in r.explanation


def test_matched_goals_are_honest(menu, catalog):
    for r in recs(menu, catalog, goals=["LOWER_CALORIE"]):
        if Goal.LOWER_CALORIE in r.matchedGoals:
            assert r.perServing.kcal <= 180
