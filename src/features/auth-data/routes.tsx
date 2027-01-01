import type { RouteEntry } from '../../app/router';
import { S01ConnectSourcesPage } from './S01ConnectSourcesPage';
import { S02SkuMapperPage } from './S02SkuMapperPage';
import { S08HealthPage } from './S08HealthPage';
import { S11InvitePage } from './S11InvitePage';
import { S14LoginPage } from './S14LoginPage';
import { S15CreateWorkspacePage } from './S15CreateWorkspacePage';
import { S16PreferencesPage } from './S16PreferencesPage';
import { S34DataSourcesPage } from './S34DataSourcesPage';
import { S35DataQualityPage } from './S35DataQualityPage';

export const routes: RouteEntry[] = [
  { path: '/login', Component: S14LoginPage },
  { path: '/onboarding/workspace', Component: S15CreateWorkspacePage },
  { path: '/onboarding/sources', Component: S01ConnectSourcesPage },
  { path: '/invite/:id', Component: S11InvitePage },
  { path: '/account/preferences', Component: S16PreferencesPage },
  { path: '/sync/sku-mapper', Component: S02SkuMapperPage },
  { path: '/settings/health', Component: S08HealthPage },
  { path: '/data/sources', Component: S34DataSourcesPage },
  { path: '/data/quality', Component: S35DataQualityPage },
];
