export const flightsApiMethods = {
  // Get a flight by ID
  async getFlight(id) {
    const response = await this.request(`/flights/${id}`, {
      method: 'GET',
    });
    return await response.json();
  },

  // Get flight details (with pairs, stats, etc.)
  async getFlightDetails(id) {
    const response = await this.request(`/flights/${id}/detail`, {
      method: 'GET',
    });
    return await response.json();
  },

  // Get flight assignments (veterans, guardians, counts)
  async getFlightAssignments(id) {
    const response = await this.request(`/flights/${id}/assignments`, {
      method: 'GET',
    });
    return await response.json();
  },

  // Add veterans from waitlist to flight
  async addVeteransToFlight(id, veteranCount) {
    const response = await this.request(`/flights/${id}/assignments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ veteranCount }),
    });
    return await response.json();
  },

  // Get all flights
  async listFlights() {
    const response = await this.request('/flights', {
      method: 'GET',
    });
    const data = await response.json();
    // Handle response wrapping - if data has rows property, extract it
    return Array.isArray(data) ? data : data.rows || data;
  },

  // Create a new flight
  async createFlight(data) {
    const response = await this.request('/flights', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await response.json();
  },

  // Update a flight
  async updateFlight(id, data) {
    const response = await this.request(`/flights/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return await response.json();
  },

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
  },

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
  },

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
  },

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
  },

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
  },
};
