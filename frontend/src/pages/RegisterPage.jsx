// src/pages/RegisterPage.jsx
import React, { useState } from 'react';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    fatherName: '',
    motherName: '',
    birthDate: '',
    nationalId: '',
    phone: '',
    region: '',
    address: '',
    startDate: '',
    endDate: '',
    speed: '2',
  });

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const speedOptions = [
    { value: '1', label: '1 Mbps', price: '75,000 ل.س' },
    { value: '2', label: '2 Mbps', price: '145,000 ل.س' },
    { value: '3', label: '3 Mbps', price: '200,000 ل.س' },
    { value: '4', label: '4 Mbps', price: '250,000 ل.س' },
    { value: '8', label: '8 Mbps', price: '500,000 ل.س' },
    { value: '16', label: '16 Mbps', price: '960,000 ل.س' },
    { value: '32', label: '32 Mbps', price: '1,920,000 ل.س' },
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');

    try {
      const response = await fetch('http://localhost:5000/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (response.ok) {
        setMessage(`✅ تم إنشاء الحساب بنجاح!\n\nرقم الجوال: ${data.phone}\nكلمة المرور الافتراضية: 123456\n\nيمكنك الآن تسجيل الدخول.`);
        setFormData({
          firstName: '', lastName: '', fatherName: '', motherName: '',
          birthDate: '', nationalId: '', phone: '', region: '',
          address: '', startDate: '', endDate: '', speed: '2'
        });
      } else {
        throw new Error(data.error || 'فشل في الحفظ');
      }
    } catch (err) {
      setMessage(`❌ ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedSpeed = speedOptions.find(s => s.value === formData.speed);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4" dir="rtl">
      <div className="max-w-4xl mx-auto">
        <header className="bg-blue-600 text-white shadow-md rounded-xl mb-6">
          <div className="container mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center space-x-3 space-x-reverse">
              <div className="bg-white text-blue-600 w-10 h-10 rounded-full flex items-center justify-center font-bold">I</div>
              <h1 className="text-xl font-bold">INFININET — تسجيل عميل جديد</h1>
            </div>
            <button 
              onClick={() => window.history.back()}
              className="bg-gray-700 hover:bg-gray-800 px-4 py-2 rounded-lg text-sm flex items-center space-x-1 space-x-reverse"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              رجوع
            </button>
          </div>
        </header>

        <div className="bg-white rounded-2xl shadow-lg p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {message && (
              <div className={`p-4 rounded-lg ${message.includes('✅') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                <pre className="whitespace-pre-line">{message}</pre>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* العمود الأيسر */}
              <div className="space-y-5">
                <h2 className="text-lg font-bold text-gray-800 border-b pb-2">المعلومات الشخصية</h2>
                
                <div>
                  <label className="block text-gray-700 mb-1">الاسم *</label>
                  <input
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="زياد"
                    required
                  />
                </div>

                <div>
                  <label className="block text-gray-700 mb-1">الكنية *</label>
                  <input
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="عوض"
                    required
                  />
                </div>

                <div>
                  <label className="block text-gray-700 mb-1">اسم الأب</label>
                  <input
                    type="text"
                    name="fatherName"
                    value={formData.fatherName}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="محمد"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 mb-1">اسم الأم</label>
                  <input
                    type="text"
                    name="motherName"
                    value={formData.motherName}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="فاطمة"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-gray-700 mb-1">التولد</label>
                    <input
                      type="date"
                      name="birthDate"
                      value={formData.birthDate}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 mb-1">الرقم الوطني</label>
                    <input
                      type="text"
                      name="nationalId"
                      value={formData.nationalId}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="1234567890"
                    />
                  </div>
                </div>
              </div>

              {/* العمود الأيمن */}
              <div className="space-y-5">
                <h2 className="text-lg font-bold text-gray-800 border-b pb-2">معلومات الخدمة</h2>
                
                <div>
                  <label className="block text-gray-700 mb-1">رقم الجوال *</label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="09XXXXXXXX"
                    required
                  />
                </div>

                <div>
                  <label className="block text-gray-700 mb-1">المنطقة *</label>
                  <input
                    type="text"
                    name="region"
                    value={formData.region}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="الزاهرة، دمشق"
                    required
                  />
                </div>

                <div>
                  <label className="block text-gray-700 mb-1">العنوان</label>
                  <textarea
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    rows="2"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="شارع تشرين، مقابل مخبز ..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-gray-700 mb-1">تاريخ البدء *</label>
                    <input
                      type="date"
                      name="startDate"
                      value={formData.startDate}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-gray-700 mb-1">تاريخ الانتهاء *</label>
                    <input
                      type="date"
                      name="endDate"
                      value={formData.endDate}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-700 mb-1">
                    السرعة — السعر: <span className="font-bold text-blue-600">{selectedSpeed.price}</span>
                  </label>
                  <select
                    name="speed"
                    value={formData.speed}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {speedOptions.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} — {opt.price}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-center pt-4 border-t">
              <button
                type="submit"
                disabled={submitting}
                className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg transition duration-300 flex items-center space-x-2 space-x-reverse"
              >
                {submitting ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    جاري الحفظ...
                  </>
                ) : (
                  <>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    حفظ العميل
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 text-center text-gray-500 text-sm">
            <p>© 2025 INFININET — جميع الحقوق محفوظة.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;