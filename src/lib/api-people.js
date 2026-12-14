import { isValidPhoneSearchTerm } from '@/lib/phone-search';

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

  // Update a veteran's seat assignment
  async updateVeteranSeat(id, seat) {
    const response = await this.request(`/veterans/${id}/seat`, {
      method: 'PATCH',
      body: JSON.stringify({ value: seat }),
    });
    return await response.json();
  },

  // Update a veteran's apparel shirt size
  async updateVeteranApparelShirtSize(id, size) {
    const response = await this.request(`/veterans/${id}/apparel-shirt-size`, {
      method: 'PATCH',
      body: JSON.stringify({ value: size }),
    });
    return await response.json();
  },

  // Update a veteran's apparel jacket size
  async updateVeteranApparelJacketSize(id, size) {
    const response = await this.request(`/veterans/${id}/apparel-jacket-size`, {
      method: 'PATCH',
      body: JSON.stringify({ value: size }),
    });
    return await response.json();
  },

  // Update a veteran's apparel notes
  async updateVeteranApparelNotes(id, notes) {
    const response = await this.request(`/veterans/${id}/apparel-notes`, {
      method: 'PATCH',
      body: JSON.stringify({ value: notes }),
    });
    return await response.json();
  },

  // Update a veteran's mail-call received flag
  async updateVeteranMailCallReceived(id, value) {
    const response = await this.request(`/veterans/${id}/mail-call-received`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    });
    return await response.json();
  },

  // Update a veteran's mail-call adopt flag
  async updateVeteranMailCallAdopt(id, value) {
    const response = await this.request(`/veterans/${id}/mail-call-adopt`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    });
    return await response.json();
  },

  // Update a veteran's mail-call notes
  async updateVeteranMailCallNotes(id, notes) {
    const response = await this.request(`/veterans/${id}/mail-call-notes`, {
      method: 'PATCH',
      body: JSON.stringify({ value: notes }),
    });
    return await response.json();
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

  // Update a guardian's seat assignment
  async updateGuardianSeat(id, seat) {
    const response = await this.request(`/guardians/${id}/seat`, {
      method: 'PATCH',
      body: JSON.stringify({ value: seat }),
    });
    return await response.json();
  },

  // Update a guardian's apparel shirt size
  async updateGuardianApparelShirtSize(id, size) {
    const response = await this.request(`/guardians/${id}/apparel-shirt-size`, {
      method: 'PATCH',
      body: JSON.stringify({ value: size }),
    });
    return await response.json();
  },

  // Update a guardian's apparel jacket size
  async updateGuardianApparelJacketSize(id, size) {
    const response = await this.request(`/guardians/${id}/apparel-jacket-size`, {
      method: 'PATCH',
      body: JSON.stringify({ value: size }),
    });
    return await response.json();
  },

  // Update a guardian's apparel notes
  async updateGuardianApparelNotes(id, notes) {
    const response = await this.request(`/guardians/${id}/apparel-notes`, {
      method: 'PATCH',
      body: JSON.stringify({ value: notes }),
    });
    return await response.json();
  },

  // Update a guardian's flight waiver flag
  async updateGuardianWaiver(id, value) {
    const response = await this.request(`/guardians/${id}/waiver`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    });
    return await response.json();
  },

  // Update a guardian's training see-doc flag
  async updateGuardianTrainingSeeDoc(id, value) {
    const response = await this.request(`/guardians/${id}/training-see-doc`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    });
    return await response.json();
  },
};
