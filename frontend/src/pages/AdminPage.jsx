// src/pages/AdminPage.jsx — مع دعم التعديل والحذف
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const AdminPage = () => {
  const [user, setUser] = useState(null);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ search: '', region: '', status: '', speed: '' });
  const [exporting, setExporting] = useState(false);
  const [editingClient, setEditingClient] = useState(null); // ✅ لتعديل العميل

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
        if (userObj.role !== 'admin') {
          alert('غير مسموح بالوصول');
          localStorage.clear();
          navigate('/');
          return;
        }
        await loadClients(token);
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

  const loadClients = async (token) => {
    try {
      const url = new URL('http://localhost:5000/api/admin/clients');
      url.searchParams.append('only_valid', 'true');
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setClients(data.clients);
    } catch (err) {
      console.error('فشل في جلب العملاء:', err);
      alert('❌ فشل في جلب البيانات');
    }
  };

  // ✅ حذف عميل
  const handleDelete = async (id) => {
    if (!window.confirm('⚠️ هل أنت متأكد من حذف هذا العميل؟ لن يمكن التراجع.')) return;

    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/admin/clients/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        alert('✅ تم الحذف بنجاح');
        loadClients(token);
      } else {
        const err = await res.json();
        alert('❌ ' + (err.error || 'فشل في الحذف'));
      }
    } catch (err) {
      alert('❌ خطأ في الاتصال بالخادم');
    }
  };

  // ✅ فتح نافذة تعديل
  const handleEdit = (client) => {
    setEditingClient({ ...client });
  };

  // ✅ حفظ التعديل
  const handleSaveEdit = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`http://localhost:5000/api/admin/clients/${editingClient.id}`, {
        method: 'PUT',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          firstName: editingClient.name.split(' ')[0] || '',
          lastName: editingClient.name.split(' ')[1] || '',
          phone: editingClient.phone,
          region: editingClient.region,
          endDate: editingClient.endDate,
          speed: parseInt(editingClient.speed) || 4
        })
      });
      if (res.ok) {
        alert('✅ تم التعديل بنجاح');
        setEditingClient(null);
        loadClients(token);
      } else {
        const err = await res.json();
        alert('❌ ' + (err.error || 'فشل في التعديل'));
      }
    } catch (err) {
      alert('❌ خطأ في الاتصال بالخادم');
    }
  };

  // ... (بقية الدوال: handleFilterChange, applyFilters, exportToExcel — كما في الإصدار السابق)

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-gray-600 border-t-transparent"></div>
          <p className="mt-2 text-gray-600">جارٍ تحميل بيانات الإدارة...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* شريط علوي — ✅ مثبت */}
      <header className="bg-gradient-to-r from-gray-700 to-gray-800 text-white shadow-lg sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="bg-white text-gray-700 w-10 h-10 rounded-full flex items-center justify-center font-bold text-xl">I</div>
            <h1 className="text-xl font-bold tracking-wide">INFININET - لوحة المدير</h1>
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
        {/* ... أدوات التحكم (الفلاتر، التصدير) كما في الإصدار السابق ... */}

        {/* جدول العملاء — ✅ مع أزرار تعديل وحذف */}
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-14 z-10"> {/* ✅ يثبت تحت الشريط العلوي */}
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">الرقم</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">الاسم</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">الجوال</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">المنطقة</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">الحالة</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">السرعة</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">ينتهي في</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">الإجراءات</th> {/* ✅ عمود جديد */}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {clients.length === 0 ? (
                  <tr><td colSpan="8" className="px-6 py-4 text-center text-gray-500">لا توجد بيانات</td></tr>
                ) : (
                  clients.map((client, index) => (
                    <tr key={client.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{index + 1}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{client.name}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{client.phone}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{client.region}</td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          client.status === 'نشط' ? 'bg-green-100 text-green-800' :
                          client.status === 'منتهٍ' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                        }`}>{client.status}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{client.speed} Mbps</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{client.endDate}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex space-x-2 space-x-reverse">
                          <button 
                            onClick={() => handleEdit(client)}
                            className="text-blue-600 hover:text-blue-900"
                            title="تعديل"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                              <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" />
                            </svg>
                          </button>
                          <button 
                            onClick={() => handleDelete(client.id)}
                            className="text-red-600 hover:text-red-900"
                            title="حذف"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="bg-gray-50 px-6 py-3 text-sm text-gray-700">
            إجمالي العملاء الحقيقيين: <span className="font-bold">{clients.length}</span>
          </div>
        </div>

        {/* نافذة تعديل منبثقة — ✅ */}
        {editingClient && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6 mx-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-gray-800">تعديل بيانات العميل</h3>
                <button 
                  onClick={() => setEditingClient(null)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  &times;
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">الاسم الكامل</label>
                  <input
                    type="text"
                    value={editingClient.name}
                    onChange={(e) => setEditingClient({...editingClient, name: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">رقم الجوال</label>
                  <input
                    type="tel"
                    value={editingClient.phone}
                    onChange={(e) => setEditingClient({...editingClient, phone: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">المنطقة</label>
                  <input
                    type="text"
                    value={editingClient.region}
                    onChange={(e) => setEditingClient({...editingClient, region: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">ينتهي في</label>
                  <input
                    type="date"
                    value={new Date(editingClient.endDate).toISOString().split('T')[0]}
                    onChange={(e) => setEditingClient({...editingClient, endDate: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">السرعة (م.ب.ت)</label>
                  <select
                    value={editingClient.speed}
                    onChange={(e) => setEditingClient({...editingClient, speed: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    {[1,2,3,4,8,16,32].map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="flex space-x-3 space-x-reverse">
                  <button
                    onClick={handleSaveEdit}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg"
                  >
                    حفظ التعديلات
                  </button>
                  <button
                    onClick={() => setEditingClient(null)}
                    className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-lg"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPage;