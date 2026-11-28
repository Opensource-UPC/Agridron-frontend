export const environment = {
  production: false,
  // Relative prefix so the Angular dev-server proxy injects the backend URL and avoids CORS.
  AgriDronProviderApiBaseUrl: '/api-gateway',

  /**
   * 🟢 BACKEND REAL (40%): Endpoints desplegados en Spring Boot.
   * En desarrollo se usa la ruta relativa `/api/v1`, que `proxy.conf.json` redirige al backend
   * para evitar el bloqueo CORS de `localhost:4200`.
   */
  realBackendApiUrl: '/api/v1',

  /**
   * 🟡 FAKE API (60%): Endpoints simulados (Misiones, Agroquímicos, Incidentes, etc.).
   * Puedes usar la API simulada desplegada en Render o localmente 'http://localhost:3000/api/v1'.
   */
  fakeApiUrl: 'https://agridron-mock-api.onrender.com',

  AgriDronProviderProductsEndpointPath: '/products',
  AgriDronProviderCartsEndpointPath: '/carts',
  AgriDronProviderUsersEndpointPath: '/users',
  AgriDronProviderSignInEndpointPath: '/authentication/sign-in',
  reverseGeocodingUrl: 'https://api.bigdatacloud.net/data/reverse-geocode-client',
  /** Weather simulator (debug panel) on Home. true = sliders to test the weather alerts locally, false = real data only. */
  debugMode: false,
  AgriDronProviderFarmsEndpointPath: '/farms',
  AgriDronProviderParcelsEndpointPath: '/parcels',
  AgriDronProviderFumigationAreasEndpointPath: '/fumigation-areas',
  AgriDronProviderCropsEndpointPath: '/crops',
  AgriDronProviderMissionReportsEndpointPath: '/mission-reports',
  AgriDronProviderMissionHistoriesEndpointPath: '/mission-histories',
  AgriDronProviderOperationalMetricsEndpointPath: '/operational-metrics',
  AgriDronProviderPerformanceIndicatorsEndpointPath: '/performance-indicators',
  weatherApiBaseUrl: 'https://api.open-meteo.com',
  weatherEndpointPath: '/v1/forecast',

  ////De Edwin
  AgriDronProviderDronesMetricsEndpointPath: '/drones',
  AgriDronProvideChemicalsEndpointPath: '/agrochemicals',
  AgriDronProvideNozzlesEndpointPath: '/nozzles',
  AgriDronProvideMaintenanceRecordEndpointPath: '/maintenance-records',
  AgriDronProviderDroneIncidentsEndpointPath: '/drone-incidents',

  AgriDronProviderMissionsEndpointPath: '/missions',
  AgriDronProviderMissionResultsEndpointPath: '/mission-results',
  AgriDronProviderIncidentsEndpointPath: '/incidents',
  AgriDronProviderOperationStatusesEndpointPath: '/operation-status',
};
