// API client for interacting with the backend API
import { toast } from '@/components/core/toaster';
import { tokenManager } from '@/lib/auth/domain/tokenManager';
import { friendlyForbiddenMessage } from '@/lib/auth/permissions';
import { notifyPermissionsStale } from '@/lib/auth/permissions-refresh';
import { isValidPhoneSearchTerm } from '@/lib/phone-search';
import { paths } from '@/paths';

class ApiClient {
  constructor() {
    // No fallback: a missing NEXT_PUBLIC_API_URL must fail loudly rather than
    // silently pointing a build at the wrong environment's API.
    // CI enforces this via scripts/check-build-env.mjs before deploying.
    this.baseUrl = process.env.NEXT_PUBLIC_API_URL;
  }

  // Handle unauthorized errors by clearing tokens and redirecting to login
  handleUnauthorized() {
    try {
      void tokenManager.clearTokens();
      // Clear user and flights data
      if (typeof window !== 'undefined') {
        localStorage.removeItem('user-data');
        localStorage.removeItem('flights-list');
        // Redirect to login page
        window.location.href = paths.auth.domain.signIn;
      }
    } catch (error) {
      console.error('Error handling unauthorized:', error);
    }
  }

  // Get the authentication token using token manager
  async getToken() {
    if (typeof window !== 'undefined') {
      return await tokenManager.getValidToken();
    }
    return null;
  }

  // Build headers with authentication
  async getHeaders() {
    const token = await this.getToken();
    const headers = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    return headers;
  }

  // Generic request method with token refresh handling
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    
    try {
      // Get headers with valid token
      const headers = await this.getHeaders();
      
      const config = {
        ...options,
        headers: {
          ...headers,
          ...options.headers,
        },
      };

      const response = await fetch(url, config);
      
      if (!response.ok) {
        // If unauthorized and we have a refresh token, try to refresh and retry
        if (response.status === 401) {
          const hasRefreshSession = tokenManager.hasRefreshSession();

          if (hasRefreshSession) {
            const newToken = await tokenManager.refreshToken();
            
            // If token refresh successful, retry the request
            if (newToken) {
              config.headers['Authorization'] = `Bearer ${newToken}`;
              const retryResponse = await fetch(url, config);
              
              if (!retryResponse.ok) {
                // Still failing after refresh - handle as unauthorized
                this.handleUnauthorized();
                const errorData = await retryResponse.json().catch(() => ({}));
                const error = new Error(errorData.error || errorData.message || `API request failed with status ${retryResponse.status}`);
                error.status = retryResponse.status;
                throw error;
              }
              
              return retryResponse;
            }
          }
          
          // No refresh token or refresh failed - handle as unauthorized
          this.handleUnauthorized();
        }

        const errorData = await response.json().catch(() => ({}));

        if (response.status === 403) {
          const message = friendlyForbiddenMessage(errorData);
          toast.error(message);
          if (errorData.requiredPermission) {
            notifyPermissionsStale();
          }
          const forbidden = new Error(message);
          forbidden.status = 403;
          if (errorData.requiredPermission) {
            forbidden.requiredPermission = errorData.requiredPermission;
          }
          throw forbidden;
        }

        const error = new Error(errorData.error || errorData.message || `API request failed with status ${response.status}`);
        error.status = response.status;
        throw error;
      }

      return response;
    } catch (error) {
      const status = error?.status;
      console.error('API request error', typeof status === 'number' ? status : 'unknown');
      throw error;
    }
  }

  /**
   * Permission summary for the signed-in user.
   * Auth-only on the API so an account with no roles still gets 200.
   */
  async getPermissions() {
    const response = await this.request('/user/permissions', {
      method: 'GET',
    });
    return await response.json();
  }

  /**
   * Version from the public OpenAPI document this UI is calling.
   * Unauthenticated on purpose: do not use request(), which attaches a bearer
   * token and treats 401 as a signed-out session.
   * Returns null when the document cannot be read.
   */
  async getPublicApiVersion() {
    const baseUrl = (this.baseUrl || '').replace(/\/$/, '');
    if (!baseUrl) {
      return null;
    }

    try {
      const response = await fetch(`${baseUrl}/openapi.json`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        return null;
      }

      const spec = await response.json();
      const version = spec?.info?.version;
      if (typeof version !== 'string') {
        return null;
      }

      const trimmed = version.trim();
      return trimmed || null;
    } catch {
      return null;
    }
  }

  // Search for veterans and guardians
  async search({ limit = 25, lastname = '', phone_num = '', status = 'Active', flight = 'All' }) {
    try {
      const queryParams = new URLSearchParams();
      const usePhoneSearch = isValidPhoneSearchTerm(phone_num);

      if (limit) queryParams.append('limit', limit);
      if (usePhoneSearch) {
        queryParams.append('phone_num', phone_num);
      } else if (lastname) {
        queryParams.append('lastname', lastname);
      }
      if (status) queryParams.append('status', status);
      if (flight && flight !== 'All') queryParams.append('flight', flight);

      const response = await this.request(`/search?${queryParams.toString()}`, {
        method: 'GET',
      });

      return await response.json();
    } catch (error) {
      toast.error(`Search failed: ${error.message}`);
      throw error;
    }
  }

  // Search for veterans specifically
  async searchVeterans({ limit = 25, lastname = '', status = 'Active' } = {}) {
    try {
      const queryParams = new URLSearchParams();
      
      if (limit) queryParams.append('limit', limit);
      if (lastname) queryParams.append('lastname', lastname);
      if (status) queryParams.append('status', status);
      queryParams.append('type', 'Veteran'); // Filter to veterans only

      const response = await this.request(`/veterans/search?${queryParams.toString()}`, {
        method: 'GET',
      });

      const data = await response.json();
      // Handle response wrapping - if data has rows property, extract it
      return Array.isArray(data) ? data : (data.rows || data);
    } catch (error) {
      toast.error(`Veteran search failed: ${error.message}`);
      throw error;
    }
  }

  // Get a veteran by ID
  async getVeteran(id) {
    try {
      const response = await this.request(`/veterans/${id}`, {
        method: 'GET',
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to fetch veteran: ${error.message}`);
      throw error;
    }
  }

  // Create a new veteran
  async createVeteran(data) {
    try {
      const response = await this.request('/veterans', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to create veteran: ${error.message}`);
      throw error;
    }
  }

  // Update a veteran
  async updateVeteran(id, data) {
    try {
      const response = await this.request(`/veterans/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to update veteran: ${error.message}`);
      throw error;
    }
  }

  // Update a veteran's seat assignment
  async updateVeteranSeat(id, seat) {
    try {
      const response = await this.request(`/veterans/${id}/seat`, {
        method: 'PATCH',
        body: JSON.stringify({ value: seat }),
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to update veteran seat: ${error.message}`);
      throw error;
    }
  }

  // Update a veteran's apparel shirt size
  async updateVeteranApparelShirtSize(id, size) {
    const response = await this.request(`/veterans/${id}/apparel-shirt-size`, {
      method: 'PATCH',
      body: JSON.stringify({ value: size }),
    });
    return await response.json();
  }

  // Update a veteran's apparel jacket size
  async updateVeteranApparelJacketSize(id, size) {
    const response = await this.request(`/veterans/${id}/apparel-jacket-size`, {
      method: 'PATCH',
      body: JSON.stringify({ value: size }),
    });
    return await response.json();
  }

  // Update a veteran's apparel notes
  async updateVeteranApparelNotes(id, notes) {
    const response = await this.request(`/veterans/${id}/apparel-notes`, {
      method: 'PATCH',
      body: JSON.stringify({ value: notes }),
    });
    return await response.json();
  }

  // Update a veteran's mail-call received flag
  async updateVeteranMailCallReceived(id, value) {
    const response = await this.request(`/veterans/${id}/mail-call-received`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    });
    return await response.json();
  }

  // Update a veteran's mail-call adopt flag
  async updateVeteranMailCallAdopt(id, value) {
    const response = await this.request(`/veterans/${id}/mail-call-adopt`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    });
    return await response.json();
  }

  // Update a veteran's mail-call notes
  async updateVeteranMailCallNotes(id, notes) {
    const response = await this.request(`/veterans/${id}/mail-call-notes`, {
      method: 'PATCH',
      body: JSON.stringify({ value: notes }),
    });
    return await response.json();
  }

  // Delete a veteran
  async deleteVeteran(id) {
    try {
      const response = await this.request(`/veterans/${id}`, {
        method: 'DELETE',
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to delete veteran: ${error.message}`);
      throw error;
    }
  }

  // Get a guardian by ID
  async getGuardian(id) {
    try {
      const response = await this.request(`/guardians/${id}`, {
        method: 'GET',
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to fetch guardian: ${error.message}`);
      throw error;
    }
  }

  // Create a new guardian
  async createGuardian(data) {
    try {
      const response = await this.request('/guardians', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to create guardian: ${error.message}`);
      throw error;
    }
  }

  // Update a guardian
  async updateGuardian(id, data) {
    try {
      const response = await this.request(`/guardians/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to update guardian: ${error.message}`);
      throw error;
    }
  }

  // Update a guardian's seat assignment
  async updateGuardianSeat(id, seat) {
    try {
      const response = await this.request(`/guardians/${id}/seat`, {
        method: 'PATCH',
        body: JSON.stringify({ value: seat }),
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to update guardian seat: ${error.message}`);
      throw error;
    }
  }

  // Update a guardian's apparel shirt size
  async updateGuardianApparelShirtSize(id, size) {
    const response = await this.request(`/guardians/${id}/apparel-shirt-size`, {
      method: 'PATCH',
      body: JSON.stringify({ value: size }),
    });
    return await response.json();
  }

  // Update a guardian's apparel jacket size
  async updateGuardianApparelJacketSize(id, size) {
    const response = await this.request(`/guardians/${id}/apparel-jacket-size`, {
      method: 'PATCH',
      body: JSON.stringify({ value: size }),
    });
    return await response.json();
  }

  // Update a guardian's apparel notes
  async updateGuardianApparelNotes(id, notes) {
    const response = await this.request(`/guardians/${id}/apparel-notes`, {
      method: 'PATCH',
      body: JSON.stringify({ value: notes }),
    });
    return await response.json();
  }

  // Update a guardian's flight waiver flag
  async updateGuardianWaiver(id, value) {
    const response = await this.request(`/guardians/${id}/waiver`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    });
    return await response.json();
  }

  // Update a guardian's training see-doc flag
  async updateGuardianTrainingSeeDoc(id, value) {
    const response = await this.request(`/guardians/${id}/training-see-doc`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    });
    return await response.json();
  }

  // Delete a guardian
  async deleteGuardian(id) {
    try {
      const response = await this.request(`/guardians/${id}`, {
        method: 'DELETE',
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to delete guardian: ${error.message}`);
      throw error;
    }
  }

  // Get a flight by ID
  async getFlight(id) {
    try {
      const response = await this.request(`/flights/${id}`, {
        method: 'GET',
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to fetch flight: ${error.message}`);
      throw error;
    }
  }

  // Get flight details (with pairs, stats, etc.)
  async getFlightDetails(id) {
    try {
      const response = await this.request(`/flights/${id}/detail`, {
        method: 'GET',
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to fetch flight details: ${error.message}`);
      throw error;
    }
  }

  // Get flight assignments (veterans, guardians, counts)
  async getFlightAssignments(id) {
    try {
      const response = await this.request(`/flights/${id}/assignments`, {
        method: 'GET',
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to fetch flight assignments: ${error.message}`);
      throw error;
    }
  }

  // Add veterans from waitlist to flight
  async addVeteransToFlight(id, veteranCount) {
    try {
      const response = await this.request(`/flights/${id}/assignments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ veteranCount }),
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to add veterans to flight: ${error.message}`);
      throw error;
    }
  }

  // Get all flights
  async listFlights() {
    try {
      const response = await this.request('/flights', {
        method: 'GET',
      });
      const data = await response.json();
      // Handle response wrapping - if data has rows property, extract it
      return Array.isArray(data) ? data : (data.rows || data);
    } catch (error) {
      toast.error(`Failed to fetch flights: ${error.message}`);
      throw error;
    }
  }

  // Create a new flight
  async createFlight(data) {
    try {
      const response = await this.request('/flights', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to create flight: ${error.message}`);
      throw error;
    }
  }

  // Update a flight
  async updateFlight(id, data) {
    try {
      const response = await this.request(`/flights/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to update flight: ${error.message}`);
      throw error;
    }
  }

  // Delete a flight
  async deleteFlight(id) {
    try {
      const response = await this.request(`/flights/${id}`, {
        method: 'DELETE',
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to delete flight: ${error.message}`);
      throw error;
    }
  }

  // Get recent activity
  async getRecentActivity({ type = 'modified', offset = 0, limit = 20 } = {}) {
    try {
      const queryParams = new URLSearchParams();
      
      if (type) queryParams.append('type', type);
      queryParams.append('offset', offset);
      queryParams.append('limit', limit);

      const response = await this.request(`/recent-activity?${queryParams.toString()}`, {
        method: 'GET',
      });

      return await response.json();
    } catch (error) {
      toast.error(`Failed to fetch recent activity: ${error.message}`);
      throw error;
    }
  }

  // Export flight roster as CSV
  async exportFlightRoster(flightName = '', filter = 'All') {
    try {
      const queryParams = new URLSearchParams();
      if (flightName) queryParams.append('flightName', flightName);
      if (filter) queryParams.append('filter', filter);

      const response = await this.request(`/exports/flight?${queryParams.toString()}`, {
        method: 'GET',
      });

      // Return the response object so caller can handle blob download
      return response;
    } catch (error) {
      console.error(`Failed to export flight roster: ${error.message}`);
      throw error;
    }
  }

  // Get active veteran groups from waitlist
  async getWaitlistVeteranGroups() {
    try {
      const response = await this.request('/waitlist/veteran-groups', {
        method: 'GET',
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to fetch veteran groups: ${error.message}`);
      throw error;
    }
  }

  // Home dashboard aggregate (waitlist counts and upcoming flight summaries)
  async getDashboard() {
    try {
      const response = await this.request('/dashboard', {
        method: 'GET',
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to fetch dashboard: ${error.message}`);
      throw error;
    }
  }

  async getSearchCatalog() {
    try {
      const response = await this.request('/search/catalog', {
        method: 'GET',
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to fetch search catalog: ${error.message}`);
      throw error;
    }
  }

  async postStructuredSearch(body) {
    try {
      const response = await this.request('/search/structured', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to run structured search: ${error.message}`);
      throw error;
    }
  }

  // Get waitlist
  async getWaitlist({
    type = 'veterans',
    offset = 0,
    limit = 100,
    lastname,
    vet_type,
    group,
    status,
  } = {}) {
    try {
      const queryParams = new URLSearchParams();

      queryParams.append('type', type);
      queryParams.append('offset', offset);
      queryParams.append('limit', limit);

      const trimmedLast = typeof lastname === 'string' ? lastname.trim() : '';
      if (trimmedLast) {
        queryParams.append('lastname', trimmedLast);
      }
      if (type === 'veterans') {
        const trimmedVetType = typeof vet_type === 'string' ? vet_type.trim() : '';
        const trimmedGroup = typeof group === 'string' ? group.trim() : '';
        if (trimmedVetType) {
          queryParams.append('vet_type', trimmedVetType);
        }
        if (trimmedGroup) {
          queryParams.append('group', trimmedGroup);
        }
      }
      const trimmedStatus = typeof status === 'string' ? status.trim() : '';
      if (trimmedStatus) {
        queryParams.append('status', trimmedStatus);
      }

      const response = await this.request(`/waitlist?${queryParams.toString()}`, {
        method: 'GET',
      });

      const data = await response.json();
      
      // Transform the response to simplify fields for list display
      const sourceRows = Array.isArray(data) ? data : (data.rows || []);
      
      const transformedRows = sourceRows.map(entry => {
        // For guardians, combine notes.other and medical.experience
        // For veterans, combine call.notes and flight.status_note
        let prefs = '';
        if (type === 'guardians') {
          const notesOther = entry.notes?.other || '';
          const medicalExp = entry.medical?.experience || '';
          prefs = [notesOther, medicalExp].filter(Boolean).join(' | ');
        } else {
          const callNotes = entry.call?.notes || '';
          const statusNote = entry.flight?.status_note || '';
          prefs = [callNotes, statusNote].filter(Boolean).join(' | ');
        }

        // Format name as a simple "First Last" (no nickname or middle name)
        let formattedName = entry.name;
        if (typeof entry.name === 'object') {
          formattedName = `${entry.name?.first || ''} ${entry.name?.last || ''}`.trim();
        }

        // Pairing names: veterans have a single guardian, guardians have veteran pairings
        let pairings = [];
        if (type === 'guardians') {
          pairings = (entry.veteran?.pairings || [])
            .filter((pairing) => pairing?.name)
            .map((pairing) => ({ id: pairing.id || '', name: pairing.name }));
        } else if (entry.guardian?.name) {
          pairings = [{ id: entry.guardian.id || '', name: entry.guardian.name }];
        }

        // Calculate age from birth_date
        let age = null;
        if (entry.birth_date) {
          const birthDate = new Date(entry.birth_date);
          const today = new Date();
          let calculatedAge = today.getFullYear() - birthDate.getFullYear();
          const monthDiff = today.getMonth() - birthDate.getMonth();
          if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            calculatedAge--;
          }
          age = calculatedAge;
        }

        return {
          id: entry._id || entry.id,
          name: formattedName,
          age,
          city: entry.address?.city || '',
          appdate: entry.app_date || '',
          birth_date: entry.birth_date || '',
          prefs,
          status: entry.flight?.status || '',
          vet_type: type === 'veterans' ? entry.vet_type || '' : '',
          group: type === 'veterans' ? entry.flight?.group || '' : '',
          pairings,
          position: typeof entry.position === 'number' ? entry.position : undefined,
        };
      });

      if (Array.isArray(data)) {
        return transformedRows;
      }

      const result = { rows: transformedRows };
      if (data.total_rows != null) {
        result.total_rows = data.total_rows;
      }
      if (data.offset != null) {
        result.offset = data.offset;
      }
      if (data.has_more != null) {
        result.has_more = data.has_more;
      }
      return result;
    } catch (error) {
      toast.error(`Failed to fetch waitlist: ${error.message}`);
      throw error;
    }
  }

  // Execute ad-hoc Mango query
  async postQuery(body) {
    try {
      const response = await this.request('/query', {
        method: 'POST',
        body: JSON.stringify(body),
      });

      return await response.json();
    } catch (error) {
      toast.error(`Query failed: ${error.message}`);
      throw error;
    }
  }

  // Export call center follow-up as CSV
  async exportCallCenterFollowup(flightName = '') {
    try {
      const queryParams = new URLSearchParams();
      if (flightName) queryParams.append('flightName', flightName);

      const response = await this.request(`/exports/callcenterfollowup?${queryParams.toString()}`, {
        method: 'GET',
      });

      return response;
    } catch (error) {
      console.error(`Failed to export call center follow-up: ${error.message}`);
      throw error;
    }
  }

  // --- Review applications (website intake queue) ---

  async listReviewApplications({ status = 'New', limit = 100 } = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (status) queryParams.append('status', status);
      if (limit) queryParams.append('limit', limit);

      const response = await this.request(`/review/applications?${queryParams.toString()}`, {
        method: 'GET',
      });
      const data = await response.json();
      return Array.isArray(data?.rows) ? data.rows : [];
    } catch (error) {
      toast.error(`Failed to fetch review applications: ${error.message}`);
      throw error;
    }
  }

  async getReviewApplication(id) {
    try {
      const response = await this.request(`/review/applications/${id}`, {
        method: 'GET',
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to fetch application: ${error.message}`);
      throw error;
    }
  }

  async getReviewApplicationPossibleMatches(id) {
    try {
      const response = await this.request(`/review/applications/${id}/possible-matches`, {
        method: 'GET',
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to fetch possible matches: ${error.message}`);
      throw error;
    }
  }

  async updateReviewApplication(id, data) {
    try {
      const response = await this.request(`/review/applications/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to save application: ${error.message}`);
      throw error;
    }
  }

  async updateReviewApplicationStatus(id, { app_status, app_status_note } = {}) {
    try {
      const response = await this.request(`/review/applications/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ app_status, app_status_note }),
      });
      return await response.json();
    } catch (error) {
      toast.error(`Failed to update application status: ${error.message}`);
      throw error;
    }
  }

  /**
   * Accept into logistics (server maps to Veteran/Guardian and enforces accepted_as_rev).
   */
  async acceptReviewApplication(id, { app_status_note } = {}) {
    try {
      const body = app_status_note ? { app_status_note } : {};
      const response = await this.request(`/review/applications/${id}/accept`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      return await response.json();
    } catch (error) {
      if (error.status === 409) {
        toast.error(error.message || 'Logistics record was modified since the last accept.');
      } else {
        toast.error(`Failed to accept application: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Mark a flight completed and its Active people as Flown.
   * Returns HTTP status and body so 207 partial failure is distinguishable from 200.
   */
  async completeFlight(id) {
    const response = await this.request(`/flights/${id}/complete`, {
      method: 'POST',
    });
    const body = await response.json();
    return { status: response.status, body };
  }

  /**
   * Change every person with the given Future-* status to Active.
   * Returns HTTP status and body so 207 partial failure is distinguishable from 200.
   */
  async activateFutureStatus(status) {
    const response = await this.request('/flights/future-status/activate', {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    const body = await response.json();
    return { status: response.status, body };
  }

  async listReports() {
    const response = await this.request('/reports', {
      method: 'GET',
    });
    return response.json();
  }

  async runReport(id, params = {}) {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        queryParams.append(key, String(value));
      }
    });
    const query = queryParams.toString();
    const path = query ? `/reports/${encodeURIComponent(id)}?${query}` : `/reports/${encodeURIComponent(id)}`;
    const response = await this.request(path, {
      method: 'GET',
    });
    return response.json();
  }

  // Export tour lead as CSV
  async exportTourLead(flightName = '') {
    try {
      const queryParams = new URLSearchParams();
      if (flightName) queryParams.append('flightName', flightName);

      const response = await this.request(`/exports/tourlead?${queryParams.toString()}`, {
        method: 'GET',
      });

      return response;
    } catch (error) {
      console.error(`Failed to export tour lead: ${error.message}`);
      throw error;
    }
  }
}

export const api = new ApiClient(); 