// frontend/src/services/api.js
const API_BASE_URL = 'http://localhost:5000/api';

// ✅ نظام تخزين مؤقت
const cache = new Map();
const cacheKey = (endpoint, id) => `${endpoint}-${id?.substring(0, 6)}`;
export const getCachedData = (key) => {
  const item = cache.get(key);
  if (item && Date.now() - item.timestamp < 5 * 60 * 1000) {
    return item.data;
  }
  cache.delete(key);
  return null;
};
export const setCachedData = (key, data) => {
  cache.set(key, { data, timestamp: Date.now() });
};

// ✅ تسجيل الدخول — برقم الجوال
export const login = async ({ phone, password }) => {
  const response = await fetch(`${API_BASE_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, password })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'فشل في تسجيل الدخول');
  }
  return response.json();
};

// ✅ جلب بيانات العميل
export const getClientProfile = async (token) => {
  const key = cacheKey('client-profile', token);
  const cached = getCachedData(key);
  if (cached) return { success: true, ...cached };

  const response = await fetch(`${API_BASE_URL}/client/profile`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'فشل في جلب بيانات الحساب');
  }

  const data = await response.json();
  setCachedData(key, {
    user: data.user,
    subscription: data.subscription,
    invoices: data.invoices
  });
  return data;
};