import type { RouteEntry } from '../../app/router';
import { S18InventoryPage } from './S18InventoryPage';
import { S19SkuDetailPage } from './S19SkuDetailPage';
import { S23ForecastPage } from './S23ForecastPage';
import { S24ReplenishPage } from './S24ReplenishPage';
import { S25TransfersPage } from './S25TransfersPage';
import { S28ScenariosPage } from './S28ScenariosPage';
import { S12ActionsPage } from './S12ActionsPage';
import { S29ActionDetailPage } from './S29ActionDetailPage';
import { S30TasksPage } from './S30TasksPage';

export const routes: RouteEntry[] = [
  { path: '/inventory', Component: S18InventoryPage },
  { path: '/inventory/sku/:id', Component: S19SkuDetailPage },
  { path: '/inventory/forecast', Component: S23ForecastPage },
  { path: '/inventory/replenish', Component: S24ReplenishPage },
  { path: '/inventory/transfers', Component: S25TransfersPage },
  { path: '/actions/scenarios', Component: S28ScenariosPage },
  { path: '/actions', Component: S12ActionsPage },
  { path: '/actions/:id', Component: S29ActionDetailPage },
  { path: '/tasks', Component: S30TasksPage },
];
