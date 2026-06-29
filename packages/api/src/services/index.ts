import { env, isProd } from '../lib/env';
import {
  createCardRepo,
  createCategoryRepo,
  createMemberRepo,
  createSubcategoryRepo,
} from '../repositories/catalogRepos';
import { createExpenseRepo } from '../repositories/expenseRepo';
import { createIncomeRepo } from '../repositories/incomeRepo';
import { createMonthRepo } from '../repositories/monthRepo';
import { type SessionRepo, createSessionRepo } from '../repositories/sessionRepo';
import { createUsageRepo } from '../repositories/usageRepo';
import { createUserRepo } from '../repositories/userRepo';
import { type AuthService, createAuthService } from './authService';
import { type CatalogService, createCatalogService } from './catalogService';
import { type ExpenseService, createExpenseService } from './expenseService';
import { type MonthService, createMonthService } from './monthService';

export interface Services {
  auth: AuthService;
  catalog: CatalogService;
  months: MonthService;
  expenses: ExpenseService;
  sessions: SessionRepo;
}

/** Cablea repositorios + servicios. Sin I/O al construir (Mongoose es lazy). */
export function createServices(): Services {
  const users = createUserRepo();
  const sessions = createSessionRepo();
  const auth = createAuthService(users, sessions, {
    registerTokens: env.REGISTER_TOKENS,
    maxUsers: env.MAX_USERS,
    isProd,
    loginMaxAttempts: env.LOGIN_MAX_ATTEMPTS,
    loginLockMinutes: env.LOGIN_LOCK_MINUTES,
  });
  const catalog = createCatalogService({
    categories: createCategoryRepo(),
    subcategories: createSubcategoryRepo(),
    cards: createCardRepo(),
    members: createMemberRepo(),
    usage: createUsageRepo(),
  });
  const monthRepo = createMonthRepo();
  const months = createMonthService(monthRepo, createIncomeRepo());
  const expenses = createExpenseService(createExpenseRepo(), monthRepo);
  return { auth, catalog, months, expenses, sessions };
}
