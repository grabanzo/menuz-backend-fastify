// Tipos de base de datos exportados de Prisma
export type { 
  User, 
  Group, 
  Recipe, 
  WeeklyMenu, 
  DayMenu, 
  Meal,
  DayOfWeek,
  MealType
} from '@prisma/client';

// Tipos adicionales para la API
export interface ApiResponse<T = any> {
  data: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T = any> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ErrorResponse {
  error: string;
  message: string;
  details?: any;
}

// Tipos para ingredientes (estructura JSON flexible)
export interface Ingredient {
  name: string;
  quantity: string;
  unit: string;
  notes?: string;
}

// TIPOS PARA AUTENTICACIÓN

export interface AuthRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name?: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    name: string | null;
    isActive: boolean;
    createdAt: Date;
    group?: {
      id: string;
      name: string;
    } | null;
  };
  tokens: {
    accessToken: string;
    refreshToken: string;
  };
  message: string;
}

// TIPOS PARA USUARIOS

export interface UpdateUserRequest {
  email?: string;
  name?: string;
}

export interface JoinGroupRequest {
  groupId: string;
}

// TIPOS PARA GRUPOS

export interface CreateGroupRequest {
  name: string;
}

export interface UpdateGroupRequest {
  name?: string;
}

export interface GroupResponse {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  _count?: {
    users: number;
    recipes: number;
    weeklyMenus: number;
  };
}

export interface GroupWithMembersResponse extends GroupResponse {
  users: {
    id: string;
    name: string | null;
    email: string;
    createdAt: Date;
  }[];
}

// TIPOS PARA RECETAS

export interface CreateRecipeRequest {
  name: string;
  description?: string;
  instructions?: string;
  ingredients: Ingredient[];
  groupId: string;
}

export interface UpdateRecipeRequest {
  name?: string;
  description?: string;
  instructions?: string;
  ingredients?: Ingredient[];
}

export interface RecipeResponse {
  id: string;
  name: string;
  description: string | null;
  instructions: string | null;
  ingredients: Ingredient[];
  createdAt: Date;
  updatedAt: Date;
  group: {
    id: string;
    name: string;
  };
}

// TIPOS PARA MENÚS SEMANALES

export interface CreateWeeklyMenuRequest {
  name: string;
  startDate: string; // ISO date string
  groupId: string;
}

export interface UpdateWeeklyMenuRequest {
  name?: string;
  startDate?: string;
  isActive?: boolean;
}

export interface WeeklyMenuResponse {
  id: string;
  name: string;
  startDate: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  group: {
    id: string;
    name: string;
  };
}

export interface WeeklyMenuWithDaysResponse extends WeeklyMenuResponse {
  days: DayMenuResponse[];
}

// TIPOS PARA DÍAS DEL MENÚ

export interface CreateDayMenuRequest {
  dayOfWeek: 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
  date: string; // ISO date string
  weeklyMenuId: string;
}

export interface DayMenuResponse {
  id: string;
  dayOfWeek: 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
  date: Date;
  createdAt: Date;
  updatedAt: Date;
  meals: MealResponse[];
}

// TIPOS PARA COMIDAS

export interface CreateMealRequest {
  mealType: 'BREAKFAST' | 'LUNCH' | 'DINNER';
  dayMenuId: string;
  recipeId?: string;
  notes?: string;
}

export interface UpdateMealRequest {
  recipeId?: string | null;
  notes?: string;
}

export interface MealResponse {
  id: string;
  mealType: 'BREAKFAST' | 'LUNCH' | 'DINNER';
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  recipe?: {
    id: string;
    name: string;
    description: string | null;
    ingredients: Ingredient[];
  } | null;
}

// Tipos para configuración
export interface DatabaseConfig {
  url: string;
}

export interface ServerConfig {
  port: number;
  host: string;
  nodeEnv: string;
}

export interface AuthConfig {
  jwtSecret: string;
}

export interface CorsConfig {
  origin: string;
}

export interface RateLimitConfig {
  max: number;
  timeWindow: number;
}
