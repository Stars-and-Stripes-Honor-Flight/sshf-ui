import { isValidPhoneSearchTerm } from '@/lib/phone-search';
import { patchValue } from '@/lib/api-patch';

export const peopleApiMethods = {
  // Search for veterans and guardians
  async search({ limit = 25, lastname = '', phone_num = '', status = 'Active', flight = 'All' }) {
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
  },

  // Search for veterans specifically
  async searchVeterans({ limit = 25, lastname = '', status = 'Active' } = {}) {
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
    return Array.isArray(data) ? data : data.rows || data;
  },

  // Get a veteran by ID
  async getVeteran(id) {
    const response = await this.request(`/veterans/${id}`, {
      method: 'GET',
    });
    return await response.json();
  },

  // Create a new veteran
  async createVeteran(data) {
    const response = await this.request('/veterans', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await response.json();
  },

  // Update a veteran
  async updateVeteran(id, data) {
    const response = await this.request(`/veterans/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return await response.json();
  },

  async updateVeteranSeat(id, seat) {
    return patchValue(this, `/veterans/${id}/seat`, seat);
  },

  async updateVeteranApparelShirtSize(id, size) {
    return patchValue(this, `/veterans/${id}/apparel-shirt-size`, size);
  },

  async updateVeteranApparelJacketSize(id, size) {
    return patchValue(this, `/veterans/${id}/apparel-jacket-size`, size);
  },

  async updateVeteranApparelNotes(id, notes) {
    return patchValue(this, `/veterans/${id}/apparel-notes`, notes);
  },

  async updateVeteranMailCallReceived(id, value) {
    return patchValue(this, `/veterans/${id}/mail-call-received`, value);
  },

  async updateVeteranMailCallAdopt(id, value) {
    return patchValue(this, `/veterans/${id}/mail-call-adopt`, value);
  },

  async updateVeteranMailCallNotes(id, notes) {
    return patchValue(this, `/veterans/${id}/mail-call-notes`, notes);
  },

  // Get a guardian by ID
  async getGuardian(id) {
    const response = await this.request(`/guardians/${id}`, {
      method: 'GET',
    });
    return await response.json();
  },

  // Create a new guardian
  async createGuardian(data) {
    const response = await this.request('/guardians', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return await response.json();
  },

  // Update a guardian
  async updateGuardian(id, data) {
    const response = await this.request(`/guardians/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return await response.json();
  },

  async updateGuardianSeat(id, seat) {
    return patchValue(this, `/guardians/${id}/seat`, seat);
  },

  async updateGuardianApparelShirtSize(id, size) {
    return patchValue(this, `/guardians/${id}/apparel-shirt-size`, size);
  },

  async updateGuardianApparelJacketSize(id, size) {
    return patchValue(this, `/guardians/${id}/apparel-jacket-size`, size);
  },

  async updateGuardianApparelNotes(id, notes) {
    return patchValue(this, `/guardians/${id}/apparel-notes`, notes);
  },

  async updateGuardianWaiver(id, value) {
    return patchValue(this, `/guardians/${id}/waiver`, value);
  },

  async updateGuardianTrainingSeeDoc(id, value) {
    return patchValue(this, `/guardians/${id}/training-see-doc`, value);
  },
};
