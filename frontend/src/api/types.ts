// Types mirroring the Spring Boot DTOs (com.tenza.dto). Prices arrive as JSON numbers from BigDecimal.

export type SizeId = "PERSONAL" | "MEDIUM" | "LARGE";
export type SigType = "TIBS_SUPREME" | "TSOM_GARDEN";
export type ToppingCategory = "MEAT" | "CHEESE" | "PLANT_PROTEIN" | "REGULAR";

export interface Option { name: string; displayName: string }
export interface SizeOption extends Option { name: SizeId; inches: number; basePrice: number }
export interface DrinkSizeOption extends Option { price: number }
export interface ToppingOption { name: string; category: ToppingCategory; regularPrice: number; extraPrice: number }

export interface SignatureInfo {
  type: SigType;
  name: string;
  description: string;
  size: SizeId;
  crust: string;
  toppings: string[];
  /** Display names, e.g. "Olive Oil". */
  sauces: string[];
  price: number;
  pricesBySize: Record<SizeId, number>;
}

export interface MenuResponse {
  sizes: SizeOption[];
  crusts: Option[];
  sauces: Option[];
  sides: Option[];
  toppingsBySize: Record<SizeId, ToppingOption[]>;
  signatures: SignatureInfo[];
  drinkSizes: DrinkSizeOption[];
  drinkFlavors: Option[];
  garlicKnots: { name: string; unitPrice: number };
  coffee: { name: string; description: string; unitPrice: number; maxCups: number };
  tax: { rate: number; jurisdiction: string };
}

export interface ToppingPick { name: string; extra: boolean }

/** PizzaRequest. Enum values use backend names (MEDIUM, WHOLE_WHEAT, OLIVE_OIL, ...). */
export interface PizzaConfig {
  signatureType: SigType | null;
  size: SizeId;
  crust: string;
  toppings: ToppingPick[];
  sauces: string[];
  sides: string[];
  stuffedCrust: boolean;
}

export interface OrderRequest {
  pizzas: PizzaConfig[];
  drinks: { size: string; flavor: string }[];
  garlicKnots: { quantity: number }[];
  coffees: { cups: number }[];
}

export interface OrderLine { name: string; description: string; price: number }
export interface Totals { subtotal: number; taxRate: number; taxAmount: number; totalPrice: number }
export interface OrderQuote extends Totals { items: OrderLine[] }
/** receiptToken is returned once, at checkout: it is the customer's private key to their own receipt. */
export interface PlacedOrder extends Totals { orderId: number; orderDateTime: string; items: OrderLine[]; message?: string; receiptToken?: string }
export interface GuestReceipt { order: PlacedOrder; receipt: string }
export interface PizzaQuote { name: string; description: string; price: number }

// ---------- AI service (forwarded by Spring Boot under /api/ai) ----------

export interface Nutrients {
  kcal: number; protein_g: number; carbs_g: number; fat_g: number;
  saturated_fat_g: number; fiber_g: number; sugar_g: number; sodium_mg: number;
}
export interface IngredientLine { name: string; kind: string; grams: number; nutrients: Nutrients; sources: { fdcId: number; description?: string; grams?: number }[]; note?: string | null }
export interface Dietary { vegan: boolean; vegetarian: boolean; contains: string[] }
export interface NutritionReport {
  pizza: PizzaConfig;
  whole: Nutrients;
  perServing: Nutrients;
  slices: number;
  servingDescription: string;
  servingGrams: number;
  totalGrams: number;
  proteinPer100Kcal: number;
  ingredients: IngredientLine[];
  dietary: Dietary;
  dataSource: string;
  disclaimer: string;
  quote?: PizzaQuote;
}

export type Goal = "HIGH_PROTEIN" | "HIGH_FIBER" | "LOWER_CALORIE" | "PLANT_BASED" | "VEGAN" | "BALANCED" | "PROTEIN_MODERATE_CALORIE";

export interface RecommendationRequest {
  goals: Goal[];
  maxCaloriesPerSlice?: number;
  minProteinPerSlice?: number;
  minFiberPerSlice?: number;
  avoidIngredients?: string[];
  basePizza?: PizzaConfig;
  size?: SizeId;
}

export interface Recommendation {
  title: string;
  kind: string;
  pizza: PizzaConfig;
  perServing: Nutrients;
  whole: Nutrients;
  deltaPerServing?: Nutrients | null;
  comparedTo?: string | null;
  changes: { added: string[]; removed: string[]; extra: string[]; crust?: { from: string; to: string } | null };
  dietary: Dietary;
  matchedGoals: Goal[];
  explanation: string;
  quote?: PizzaQuote;
}
export interface RecommendationResponse { goals: Goal[]; recommendations: Recommendation[]; source: string; disclaimer: string; rejectedSuggestions?: number }

export interface ChatTurn { role: "user" | "assistant"; content: string }
export interface ChatRequest { message: string; currentPizza?: PizzaConfig | null; history?: ChatTurn[] }
export interface ComparisonRow { name: string; perServing: Nutrients; dietary: Dietary }
export interface ChatResponse {
  answer: string;
  intent: string;
  suggestions: Recommendation[];
  comparison: ComparisonRow[];
  source: "llm" | "rules" | string;
  llm: { provider: string; model?: string; available: boolean; usedForUnderstanding?: boolean };
  disclaimer: string;
  rejectedSuggestions?: number;
}
export interface AiStatus { status: "UP" | "DOWN"; llm?: { provider: string; model?: string; available: boolean } }
