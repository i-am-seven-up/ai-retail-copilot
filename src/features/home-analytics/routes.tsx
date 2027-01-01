import type { RouteEntry } from '../../app/router';
import { S03CopilotPage } from './S03CopilotPage';
import { S05BriefingPage } from './S05BriefingPage';
import { S07ChainOverviewPage } from './S07ChainOverviewPage';
import { S10HomePage } from './S10HomePage';
import { S13BranchDiagnosticsPage } from './S13BranchDiagnosticsPage';
import { S20SalesPage } from './S20SalesPage';
import { S21ProfitPage } from './S21ProfitPage';
import { S22ChannelsPage } from './S22ChannelsPage';
import { S26CopilotHistoryPage } from './S26CopilotHistoryPage';
import { S27CopilotSavedPage } from './S27CopilotSavedPage';

export const routes: RouteEntry[] = [
  { path: '/home', Component: S10HomePage },
  { path: '/briefing', Component: S05BriefingPage },
  { path: '/copilot', Component: S03CopilotPage },
  { path: '/copilot/history', Component: S26CopilotHistoryPage },
  { path: '/copilot/saved', Component: S27CopilotSavedPage },
  { path: '/chain', Component: S07ChainOverviewPage },
  { path: '/analytics/branches/:id', Component: S13BranchDiagnosticsPage },
  { path: '/analytics/sales', Component: S20SalesPage },
  { path: '/analytics/profit', Component: S21ProfitPage },
  { path: '/analytics/channels', Component: S22ChannelsPage },
];
