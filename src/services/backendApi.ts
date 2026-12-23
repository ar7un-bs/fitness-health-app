import * as SecureStore from 'expo-secure-store';

const API_BASE = 'http://10.122.43.101:8000/api/v1';
const TOKEN_KEY = 'fitness_access_token';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function getStoredToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function setStoredToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearStoredToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const resp = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (resp.status === 204) {
    return undefined as T;
  }
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new ApiError(data.detail || `Request failed (${resp.status})`, resp.status);
  }
  return data as T;
}

// ----------------- API Endpoints -----------------

export async function apiLogin(email: string, password: string) {
  const data = await apiRequest<any>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (data?.access_token) {
    await setStoredToken(data.access_token);
  }
  return data;
}

export async function apiRegister(email: string, password: string, fullName: string) {
  const data = await apiRequest<any>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email,
      password,
      full_name: fullName,
      accepted_privacy_notice: true,
      accepted_wellness_disclaimer: true,
    }),
  });
  if (data?.access_token) {
    await setStoredToken(data.access_token);
  }
  return data;
}

export async function apiFetchProfile() {
  return apiRequest<any>('/users/profile', { method: 'GET' });
}

export async function apiUpdateProfile(profileData: any) {
  return apiRequest<any>('/users/profile', {
    method: 'PUT',
    body: JSON.stringify(profileData),
  });
}

export async function apiFetchMetrics() {
  return apiRequest<any>('/users/metrics', { method: 'GET' });
}

export async function apiGeneratePlan() {
  return apiRequest<any>('/plans/generate', { method: 'POST' });
}

export async function apiActivatePlan(planId: string) {
  return apiRequest<any>(`/plans/${planId}/activate`, { method: 'POST' });
}

export async function apiFetchActivePlan() {
  return apiRequest<any>('/plans/active', { method: 'GET' });
}

export async function apiFetchTodayWorkout() {
  return apiRequest<any>('/workouts/today', { method: 'GET' });
}

export async function apiFetchMeals() {
  return apiRequest<any>('/meals', { method: 'GET' });
}

export async function apiLogMeal(mealData: any) {
  return apiRequest<any>('/meals', {
    method: 'POST',
    body: JSON.stringify(mealData),
  });
}

export async function apiFetchWeeklyReview() {
  return apiRequest<any>('/progress/weekly-review', { method: 'GET' });
}
