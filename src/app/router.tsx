import React from 'react';
import { createHashRouter, Navigate } from 'react-router';
import { AppShell, StandaloneShell } from './AppShell';
import { ROUTE_MANIFEST } from './routeManifest';
import { PlaceholderScreen } from './PlaceholderScreen';

export interface RouteEntry {
  path: string;
  Component: React.ComponentType;
}

const routeModules = import.meta.glob<{ routes?: RouteEntry[] }>(
  '../features/*/routes.tsx',
  { eager: true }
);

const registeredRoutes = new Map<string, React.ComponentType>();
for (const mod of Object.values(routeModules)) {
  if (!mod.routes) continue;
  for (const entry of mod.routes) {
    registeredRoutes.set(entry.path, entry.Component);
  }
}

const standaloneRoutes = ROUTE_MANIFEST.filter((r) => r.shell === 'standalone');
const appRoutes = ROUTE_MANIFEST.filter((r) => r.shell === 'app');

function makeElement(meta: (typeof ROUTE_MANIFEST)[number]) {
  const Component = registeredRoutes.get(meta.path);
  return Component ? <Component /> : <PlaceholderScreen meta={meta} />;
}

export const router = createHashRouter([
  {
    path: '/',
    element: <Navigate to="/home" replace />,
  },
  {
    element: <StandaloneShell />,
    children: standaloneRoutes.map((meta) => ({
      path: meta.path,
      element: makeElement(meta),
    })),
  },
  {
    element: <AppShell />,
    children: appRoutes.map((meta) => ({
      path: meta.path,
      element: makeElement(meta),
    })),
  },
  {
    path: '*',
    element: <Navigate to="/home" replace />,
  },
]);
