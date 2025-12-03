import API_BASE_URL from '../config/api';
import { getAuthToken as getAuthTokenUtil, clearAuthData } from '../utils/auth';

class ApiService {
  constructor() {
    this.baseURL = API_BASE_URL;
    this.token = localStorage.getItem('authToken');
    this.requestQueue = new Map(); // Track ongoing requests
  }

  // Set authentication token
  setToken(token) {
    this.token = token;
    // Token will be stored by the auth utility with session ID
  }

  // Remove authentication token
  removeToken() {
    this.token = null;
    // Token will be removed by the auth utility with session ID
  }

  // Get headers for API requests
  getHeaders(includeAuth = true) {
    const headers = {
      'Content-Type': 'application/json',
    };

    // Only add Authorization header if requested and token exists
    if (includeAuth) {
      const currentToken = getAuthTokenUtil();
      if (currentToken) {
        headers.Authorization = `Bearer ${currentToken}`;
      }
    }

    return headers;
  }

  // Get auth token from auth utility
  getAuthToken() {
    return getAuthTokenUtil();
  }

  // Make API request with deduplication
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const requestKey = `${options.method || 'GET'}:${url}`;
    
    // Check if request is already in progress
    if (this.requestQueue.has(requestKey)) {
      return this.requestQueue.get(requestKey);
    }

    // Determine if this is an auth endpoint that doesn't need Authorization header
    const isAuthEndpoint = endpoint.startsWith('/auth/');
    const includeAuth = !isAuthEndpoint;

    const config = {
      headers: this.getHeaders(includeAuth),
      ...options,
    };

    const requestPromise = this._makeRequest(url, config);
    
    // Store the promise in queue
    this.requestQueue.set(requestKey, requestPromise);
    
    try {
      const result = await requestPromise;
      return result;
    } finally {
      // Remove from queue when done
      this.requestQueue.delete(requestKey);
    }
  }

  // Internal method to make the actual request
  async _makeRequest(url, config) {
    try {
      const response = await fetch(url, config);
      
      let data;
      try {
        data = await response.json();
      } catch (jsonError) {
        throw new Error('Invalid JSON response from server');
      }

      if (!response.ok) {
        // Handle token expiration (401 Unauthorized) only for authenticated endpoints
        if (response.status === 401 && !url.includes('/auth/')) {
          this.handleTokenExpiration();
          throw new Error('Session expired. Please login again.');
        }
        // Extract error message from response
        const errorMessage = data.message || data.error || `API request failed with status ${response.status}`;
        throw new Error(errorMessage);
      }

      return data;
    } catch (error) {
      throw error;
    }
  }

  // Handle token expiration
  handleTokenExpiration() {
    // Clear authentication data
    this.removeToken();
    
    // Clear session data
    clearAuthData();
    
    // Redirect to login page
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  }

  // Authentication API
  async login(email, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async verifyOTP(email, otp) {
    return this.request('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    });
  }

  async forgotPassword(email) {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async resetPassword(email, otp, newPassword) {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, otp, newPassword }),
    });
  }

  async getCurrentUser() {
    return this.request('/auth/me');
  }

  // Leads API
  async getLeads(filters = {}) {
    const queryParams = new URLSearchParams(filters).toString();
    const endpoint = queryParams ? `/leads?${queryParams}` : '/leads';
    return this.request(endpoint);
  }

  async getLead(id) {
    return this.request(`/leads/${id}`);
  }

  async createLead(leadData) {
    return this.request('/leads', {
      method: 'POST',
      body: JSON.stringify(leadData),
    });
  }

  async updateLead(id, leadData) {
    return this.request(`/leads/${id}`, {
      method: 'PUT',
      body: JSON.stringify(leadData),
    });
  }

  async deleteLead(id) {
    return this.request(`/leads/${id}`, {
      method: 'DELETE',
    });
  }

  async getAnalytics() {
    return this.request('/leads/analytics');
  }

  async getSalesRepPerformance() {
    return this.request('/leads/performance');
  }

  async getTeamLeaderPerformance() {
    return this.request('/leads/performance/team-leaders');
  }

  // Users API
  async getUsers() {
    return this.request('/users');
  }

  async getUser(id) {
    return this.request(`/users/${id}`);
  }

  async createUser(userData) {
    return this.request('/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  }

  async updateUser(id, userData) {
    return this.request(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(userData),
    });
  }

  async deleteUser(id) {
    return this.request(`/users/${id}`, {
      method: 'DELETE',
    });
  }

  // IP Management API
  async getAllowedIPs(userId) {
    return this.request(`/users/${userId}/ips`);
  }

  async updateAllowedIPs(userId, allowedIPs) {
    return this.request(`/users/${userId}/ips`, {
      method: 'PUT',
      body: JSON.stringify({ allowedIPs }),
    });
  }

  // Health check
  async healthCheck() {
    return this.request('/health');
  }
}

// Create and export singleton instance
const apiService = new ApiService();
export default apiService;
