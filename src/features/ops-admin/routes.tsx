import type { RouteEntry } from '../../app/router';
import { S06CurrentShiftPage } from './S06CurrentShiftPage';
import { S31ReportsPage } from './S31ReportsPage';
import { S32ShiftHistoryPage } from './S32ShiftHistoryPage';
import { S33ActivityPage } from './S33ActivityPage';
import { S36MembersPage } from './S36MembersPage';
import { S37BusinessSettingsPage } from './S37BusinessSettingsPage';
import { S38HelpPage } from './S38HelpPage';

export const routes: RouteEntry[] = [
  { path: '/shifts/current', Component: S06CurrentShiftPage },
  { path: '/shifts/history', Component: S32ShiftHistoryPage },
  { path: '/reports', Component: S31ReportsPage },
  { path: '/activity', Component: S33ActivityPage },
  { path: '/settings/members', Component: S36MembersPage },
  { path: '/settings/business', Component: S37BusinessSettingsPage },
  { path: '/help', Component: S38HelpPage },
];
