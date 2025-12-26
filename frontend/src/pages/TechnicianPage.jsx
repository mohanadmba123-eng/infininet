// src/pages/TechnicianPage.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const TechnicianPage = () => {
  const [user, setUser] = useState(null);
  const [outages, setOutages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ region: '', priority: '' });
  const [exporting, setExporting] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    const loadProfile = async () => {
      const token = localStorage.getItem('token');
      const userData = localStorage.getItem('user');
      if (!token || !userData) {
        navigate('/');
        return;
      }

      try {
        const userObj = JSON.parse(userData);
        setUser(userObj);
        if (userObj.role !== 'technician' && userObj.role !== 'admin') {
          alert('غير مسموح بالوصول');
          localStorage.clear();
          navigate('/');
          return;
        }
        await loadOutages(token);
      } catch (err) {
        alert('❌ ' + (err.message || 'فشل في تحميل البيانات'));
        localStorage.clear();
        navigate('/');
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const loadOutages = async (token) => {
    try {
      const url = new URL('http://localhost:5000/api/technician/outages');
      Object.keys(filters).forEach(key => {
        if (filters[key]) url.searchParams.append(key, filters[key]);
      });
      
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setOutages(data.outages);
    } catch (err) {
      console.error('فشل في جلب البلاغات:', err);
      alert('❌ فشل في جلب البلاغات');
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const applyFilters = () => {
    const token = localStorage.getItem('token');
    if (token) loadOutages(token);
  };

  const handleResolve = async (id) => {
    if (!window.confirm('✅ هل تم إصلاح الانقطاع بالفعل؟')) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/technician/outages/${id}`, {
        method: 'PUT',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: 'resolved' })
      });
      if (res.ok) {
        alert('✅ تم تحديث الحالة بنجاح');
        loadOutages(token);
      } else {
        const err = await res.json();
        alert('❌ ' + (err.error || 'فشل في التحديث'));
      }
    } catch (err) {
      alert('❌ خطأ في الاتصال بالخادم');
    }
  };

  const exportToday = async () => {
    setExporting(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:5000/api/technician/export-today', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'بلاغات_اليوم.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      alert('❌ فشل في التصدير');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-gray-600 border-t-transparent"></div>
          <p className="mt-2 text-gray-600">جارٍ تحميل بلاغات الانقطاع...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* شريط علوي */}
      <header className="bg-gradient-to-r from-gray-700 to-gray-800 text-white shadow-lg sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="bg-white text-gray-700 w-10 h-10 rounded-full flex items-center justify-center font-bold text-xl">I</div>
            <h1 className="text-xl font-bold tracking-wide">INFININET - لوحة الفني</h1>
          </div>
          <div className="flex items-center space-x-4 space-x-reverse text-sm">
            <span>مرحبًا، {user?.name}</span>
            <button 
              onClick={() => {
                localStorage.clear();
                navigate('/');
              }}
              className="bg-red-500 hover:bg-red-600 px-3 py-1 rounded-lg transition flex items-center space-x-1 space-x-reverse"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              خروج
            </button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800">بلاغات الانقطاع النشطة</h1>
          <p className="text-gray-600">إدارة بلاغات العملاء وتحديث حالة الإصلاح</p>
        </div>

        {/* أدوات التحكم */}
        <div className="bg-white rounded-xl shadow p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">المنطقة</label>
              <input
                type="text"
                name="region"
                value={filters.region}
                onChange={handleFilterChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
                placeholder="دمشق، حلب"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">الأولوية</label>
              <select
                name="priority"
                value={filters.priority}
                onChange={handleFilterChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500"
              >
                <option value="">الكل</option>
                <option value="high">🔴 عالية</option>
                <option value="medium">🟡 متوسطة</option>
                <option value="low">🟢 منخفضة</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button
                onClick={applyFilters}
                className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2.5 rounded-lg w-full font-medium transition"
              >
                تطبيق
              </button>
              <button
                onClick={() => {
                  setFilters({ region: '', priority: '' });
                  const token = localStorage.getItem('token');
                  if (token) loadOutages(token);
                }}
                className="bg-gray-300 hover:bg-gray-400 text-gray-700 px-4 py-2.5 rounded-lg font-medium transition"
              >
                إعادة
              </button>
            </div>
            <div>
              <button
                onClick={exportToday}
                disabled={exporting}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-lg w-full font-medium transition flex items-center justify-center"
              >
                {exporting ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    جاري التصدير...
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    تصدير اليوم
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* خريطة مصغّرة */}
        <div className="bg-white rounded-xl shadow overflow-hidden mb-6">
          <div className="p-4 bg-gray-50 border-b border-gray-200">
            <h3 className="font-bold text-gray-800">خريطة الانقطاعات (نموذج تجريبي)</h3>
            <p className="text-sm text-gray-600">* الخريطة التفاعلية ستُفعّل لاحقًا باستخدام leaflet.js</p>
          </div>
          <div className="p-6 text-center">
            <div className="bg-blue-50 border-2 border-dashed border-blue-300 rounded-lg p-8 max-w-2xl mx-auto">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
              <p className="mt-4 text-gray-700 font-medium">
                🗺️ خريطة الانقطاعات قيد التطوير<br />
                <span className="text-sm text-gray-500">سيتم تفعيل الخريطة التفاعلية باستخدام OpenStreetMap في الإصدار القادم</span>
              </p>
              <div className="mt-4 flex justify-center space-x-4 space-x-reverse">
                {outages.filter(o => o.priority === 'high').length > 0 && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
                    🔴 {outages.filter(o => o.priority === 'high').length} عالية
                  </span>
                )}
                {outages.filter(o => o.priority === 'medium').length > 0 && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                    🟡 {outages.filter(o => o.priority === 'medium').length} متوسطة
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* جدول البلاغات */}
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-14 z-10">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">الرقم</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">العميل</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">الجوال</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">المنطقة</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">الأولوية</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">الوقت</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {outages.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-6 py-4 text-center text-gray-500">
                      لا توجد بلاغات انقطاع نشطة
                    </td>
                  </tr>
                ) : (
                  outages.map((outage, index) => (
                    <tr key={outage.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{index + 1}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{outage.client}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{outage.phone}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{outage.region}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          outage.priority === 'high' ? 'bg-red-100 text-red-800' :
                          outage.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {outage.priority === 'high' ? '🔴 عالية' :
                           outage.priority === 'medium' ? '🟡 متوسطة' : '🟢 منخفضة'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{outage.createdAt}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button 
                          onClick={() => handleResolve(outage.id)}
                          className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg transition flex items-center space-x-1 space-x-reverse"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                          تم الإصلاح
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="bg-gray-50 px-6 py-3 text-sm text-gray-700">
            إجمالي البلاغات النشطة: <span className="font-bold">{outages.length}</span>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-gray-200 text-center text-gray-500 text-sm">
          <p>© 2025 INFININET — لوحة الفني</p>
        </div>
      </div>
    </div>
  );
};

export default TechnicianPage;