import { notifyPermissionsStale } from '@/lib/auth/permissions-refresh';

export const operationsApiMethods = {
  // Get recent activity
  async getRecentActivity({ type = 'modified', offset = 0, limit = 20 } = {}) {
    const queryParams = new URLSearchParams();

    if (type) queryParams.append('type', type);
    queryParams.append('offset', offset);
    queryParams.append('limit', limit);

    const response = await this.request(`/recent-activity?${queryParams.toString()}`, {
      method: 'GET',
    });

    return await response.json();
  },

  // Get active veteran groups from waitlist
  async getWaitlistVeteranGroups() {
    const response = await this.request('/waitlist/veteran-groups', {
      method: 'GET',
    });
    return await response.json();
  },

  // Home dashboard aggregate (waitlist counts and upcoming flight summaries)
  async getDashboard() {
    const response = await this.request('/dashboard', {
      method: 'GET',
    });
    return await response.json();
  },

  async getSearchCatalog() {
    const response = await this.request('/search/catalog', {
      method: 'GET',
    });
    return await response.json();
  },

  async postStructuredSearch(body) {
    const response = await this.request('/search/structured', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return await response.json();
  },

  async postInterpretSearch(body) {
    const response = await this.request('/search/interpret', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return await response.json();
  },

  // Get waitlist
  async getWaitlist({ type = 'veterans', offset = 0, limit = 100, lastname, vet_type, group, status } = {}) {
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
    const sourceRows = Array.isArray(data) ? data : data.rows || [];

    const transformedRows = sourceRows.map((entry) => {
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
  },

  // Execute ad-hoc Mango query
  async postQuery(body) {
    const response = await this.request('/query', {
      method: 'POST',
      body: JSON.stringify(body),
    });

    return await response.json();
  },

  // --- Review applications (website intake queue) ---

  async listReviewApplications({ status = 'New', limit = 100 } = {}) {
    const queryParams = new URLSearchParams();
    if (status) queryParams.append('status', status);
    if (limit) queryParams.append('limit', limit);

    const response = await this.request(`/review/applications?${queryParams.toString()}`, {
      method: 'GET',
    });
    const data = await response.json();
    return Array.isArray(data?.rows) ? data.rows : [];
  },

  async getReviewApplication(id) {
    const response = await this.request(`/review/applications/${id}`, {
      method: 'GET',
    });
    return await response.json();
  },

  async getReviewApplicationPossibleMatches(id) {
    const response = await this.request(`/review/applications/${id}/possible-matches`, {
      method: 'GET',
    });
    return await response.json();
  },

  async updateReviewApplication(id, data) {
    const response = await this.request(`/review/applications/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return await response.json();
  },

  async updateReviewApplicationStatus(id, { app_status, app_status_note } = {}) {
    const response = await this.request(`/review/applications/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ app_status, app_status_note }),
    });
    return await response.json();
  },

  /**
   * Accept into logistics (server maps to Veteran/Guardian and enforces accepted_as_rev).
   */
  async acceptReviewApplication(id, { app_status_note } = {}) {
    const body = app_status_note ? { app_status_note } : {};
    const response = await this.request(`/review/applications/${id}/accept`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return await response.json();
  },

  async listReports() {
    const response = await this.request('/reports', {
      method: 'GET',
    });
    return response.json();
  },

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
  },

  /**
   * Stream the full logistics database as a ZIP archive (requires exports:admin).
   * Returns the raw Response so callers can read Content-Disposition, X-Export-Id, and blob().
   */
  async exportFullData({ reason } = {}) {
    const trimmedReason = typeof reason === 'string' ? reason.trim() : '';
    const payload = trimmedReason ? { reason: trimmedReason } : {};

    try {
      return await this.request('/exports/full', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (error) {
      if (error?.status === 403 && !error?.requiredPermission) {
        notifyPermissionsStale();
      }
      throw error;
    }
  },
};
