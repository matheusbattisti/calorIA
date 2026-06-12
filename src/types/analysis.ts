export type MealType = "cafe-da-manha" | "almoco" | "jantar" | "lanche";

export interface FoodItem {
  nome: string;
  quantidade: string;
  calorias: number;
}

export interface NutritionTotals {
  calorias: number;
  proteinas: number;
  carboidratos: number;
  gorduras: number;
}

export interface MealAnalysis {
  alimentos: FoodItem[];
  totais: NutritionTotals;
}

export interface SavedMealAnalysis {
  id: string;
  data: string;
  tipoRefeicao: MealType;
  miniatura: string;
  alimentos: FoodItem[];
  totais: NutritionTotals;
}

export const DEFAULT_DAILY_CALORIE_GOAL = 2000;
