import { Routes } from '@angular/router';
import { iamGuard } from './iam/infrastructure/iam.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'auth/sign-in'
  },
  {
    path: 'home',
    canActivate: [iamGuard],
    loadComponent: () =>
      import('./shared/presentation/views/home/home').then(m => m.Home)
  },
  {
    path: 'auth',
    loadChildren: () =>
      import('./iam/presentation/iam.routes').then(m => m.iamRoutes)
  },
  {
    path: 'farms',
    canActivate: [iamGuard],
    loadChildren: () =>
      import('./fieldManagement/presentation/fieldManagement.routes').then(m => m.fieldManagementRoutes)
  },
  {
    path: 'parcels',
    canActivate: [iamGuard],
    loadChildren: () =>
      import('./fieldManagement/presentation/parcel.routes').then(m => m.parcelRoutes)
  },
  {
    path: 'crops',
    canActivate: [iamGuard],
    loadChildren: () =>
      import('./fieldManagement/presentation/crop.routes').then(m => m.cropRoutes)
  },
  {
    path: 'fumigation-areas',
    canActivate: [iamGuard],
    loadChildren: () =>
      import('./fieldManagement/presentation/fumigation-area.routes').then(m => m.fumigationAreaRoutes)
  },
  {
    path: 'flight-operations',
    canActivate: [iamGuard],
    loadChildren: () =>
        import('./flightOperations/presentation/flight-operations.routes').then(m => m.flightOperationsRoutes)
  },
  {
    path: 'analytics',
    canActivate: [iamGuard],
    loadChildren: () =>
      import('./analyticsAndReporting/presentation/analyticsAndReporting.routes').then(m => m.analyticsAndReportingRoutes)
  },
  {
    path: 'drones',
    canActivate: [iamGuard],
    loadChildren: () =>
        import('./InventoryResourceManagement/presentation/inventory-and-resource-management.routes-interceptor').then(m => m.inventoryAndResourceManagementRoutes)
  },
  {
    path: 'agrochemicals',
    canActivate: [iamGuard],
    loadChildren: () =>
        import('./InventoryResourceManagement/presentation/agrochemical-routes').then(m => m.agrochemicalRoutes)
  },
  {
    path: '**',
    loadComponent: () =>
      import('./shared/presentation/views/page-not-found/page-not-found').then(m => m.PageNotFound)
  },

];