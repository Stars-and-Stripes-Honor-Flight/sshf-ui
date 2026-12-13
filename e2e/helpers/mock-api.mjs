import { E2E_API_ORIGIN, E2E_GOOGLE_USERINFO, E2E_PERMISSIONS } from '../constants.mjs';
import {
  FLIGHT_ID,
  GUARDIAN_ID,
  VETERAN_ID,
  createFlightDetailsFixture,
  createGuardianFixture,
  createVeteranFixture,
  pairingSearchVeteranRow,
} from '../fixtures/records.mjs';
import { catalogFixture, structuredResultsFixture } from '../../src/test/home-search-fixtures.js';
import { dashboardFixture } from '../../src/components/main/overview/__tests__/dashboard-fixture.js';

function jsonResponse(body, status = 200) {
  return {
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  };
}

export function createMockApiState() {
  return {
    veteran: createVeteranFixture(),
    guardian: createGuardianFixture(),
    flightDetails: createFlightDetailsFixture(),
    lastVeteranUpdate: null,
    lastGuardianUpdate: null,
  };
}

/**
 * Installs Playwright routes for Google userinfo and the mocked REST API.
 */
export async function installMockApi(page, state = createMockApiState()) {
  await page.route(E2E_GOOGLE_USERINFO, async (route) => {
    await route.fulfill(
      jsonResponse({
        sub: 'e2e-user-1',
        email: E2E_PERMISSIONS.email,
        given_name: 'E2E',
        family_name: 'Tester',
        picture: '',
      })
    );
  });

  await page.route(`${E2E_API_ORIGIN}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();

    if (path === '/user/permissions' && method === 'GET') {
      await route.fulfill(jsonResponse(E2E_PERMISSIONS));
      return;
    }

    if (path === '/dashboard' && method === 'GET') {
      await route.fulfill(jsonResponse(dashboardFixture()));
      return;
    }

    if (path === '/search/catalog' && method === 'GET') {
      await route.fulfill(jsonResponse(catalogFixture()));
      return;
    }

    if (path === '/search/structured' && method === 'POST') {
      await route.fulfill(jsonResponse(structuredResultsFixture()));
      return;
    }

    if (path === '/flights' && method === 'GET') {
      await route.fulfill(
        jsonResponse([
          {
            _id: FLIGHT_ID,
            _rev: '1-rev',
            type: 'Flight',
            name: 'May 2026',
            flight_date: '2026-05-01',
            capacity: 40,
            completed: false,
          },
        ])
      );
      return;
    }

    if (path === `/flights/${FLIGHT_ID}` && method === 'GET') {
      await route.fulfill(
        jsonResponse({
          _id: FLIGHT_ID,
          _rev: '1-rev',
          type: 'Flight',
          name: 'May 2026',
          flight_date: '2026-05-01',
          capacity: 40,
          completed: false,
        })
      );
      return;
    }

    if (path === `/flights/${FLIGHT_ID}/detail` && method === 'GET') {
      await route.fulfill(jsonResponse(state.flightDetails));
      return;
    }

    if (path === `/flights/${FLIGHT_ID}/assignments` && method === 'GET') {
      await route.fulfill(
        jsonResponse({
          counts: {
            veterans: 2,
            guardians: 1,
            veteransConfirmed: 2,
            guardiansConfirmed: 1,
            remaining: 10,
          },
        })
      );
      return;
    }

    if (path === `/veterans/${VETERAN_ID}` && method === 'GET') {
      await route.fulfill(jsonResponse(state.veteran));
      return;
    }

    if (path === `/veterans/${VETERAN_ID}` && method === 'PUT') {
      const body = request.postDataJSON();
      state.lastVeteranUpdate = body;
      state.veteran = {
        ...state.veteran,
        ...body,
        _rev: '2-updated',
      };
      await route.fulfill(jsonResponse(state.veteran));
      return;
    }

    if (path === `/guardians/${GUARDIAN_ID}` && method === 'GET') {
      await route.fulfill(jsonResponse(state.guardian));
      return;
    }

    if (path === `/guardians/${GUARDIAN_ID}` && method === 'PUT') {
      const body = request.postDataJSON();
      state.lastGuardianUpdate = body;
      state.guardian = {
        ...state.guardian,
        ...body,
        _rev: '2-updated',
      };
      await route.fulfill(jsonResponse(state.guardian));
      return;
    }

    if (path.startsWith('/veterans/search') && method === 'GET') {
      const lastname = (url.searchParams.get('lastname') || '').trim();
      if (lastname.length >= 2) {
        await route.fulfill(jsonResponse([pairingSearchVeteranRow()]));
        return;
      }
      await route.fulfill(jsonResponse([]));
      return;
    }

    if (path === '/openapi.json' && method === 'GET') {
      await route.fulfill(jsonResponse({ info: { version: 'e2e-fixture' } }));
      return;
    }

    await route.fulfill(
      jsonResponse(
        { error: `Unmocked e2e API route: ${method} ${path}` },
        404
      )
    );
  });

  return state;
}