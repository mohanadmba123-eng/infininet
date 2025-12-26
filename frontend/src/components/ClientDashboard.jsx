// src/components/ClientDashboard.jsx
import React, { useState, useEffect } from 'react';

const ClientDashboard = () => {
  const [user, setUser] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProfile = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/';
        return;
      }

      try {
        const response = await fetch('http://localhost:5000/api/client/profile', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        if (data.success) {
          setUser(data.user);
          setSubscription(data.subscription);
          setInvoices(data.invoices);
        }
      } catch (err) {
        alert('❌ فشل في تحميل البيانات');
        localStorage.removeItem('token');
        window.location.href = '/';
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const generateInvoicePDF = (invoice) => {
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="rtl">
      <head>
        <meta charset="utf-8">
        <title>فاتورة INFININET</title>
        <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700&display=swap" rel="stylesheet">
        <style>
          body { font-family: 'Tajawal', sans-serif; margin: 20mm; line-height: 1.6; }
          .header { text-align: center; border-bottom: 2px solid #1e40af; padding-bottom: 15px; margin-bottom: 20px; }
          .header h1 { color: #1e40af; margin: 0; font-weight: bold; }
          .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th, td { padding: 10px; border: 1px solid #94a3b8; text-align: right; }
          th { background-color: #1e40af; color: white; }
          .footer { margin-top: 30px; padding-top: 15px; border-top: 1px dashed #94a3b8; font-size: 0.9em; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>INFININET</h1>
          <p>مزود خدمة واي فاي خارجي</p>
          <p>دمشق، سوريا | هاتف: +963 9XX XXX XXX</p>
        </div>
        <div class="grid">
          <div>
            <h3>فاتورة رسمية</h3>
            <p><strong>رقم الفاتورة:</strong> INV-${invoice.id.toString().padStart(4, '0')}</p>
            <p><strong>التاريخ:</strong> ${new Date().toLocaleDateString('ar-SA')}</p>
          </div>
          <div style="text-align: left;">
            <p><strong>العميل:</strong> ${user?.name}</p>
            <p><strong>المنطقة:</strong> ${user?.region}</p>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th>الوصف</th>
              <th style="text-align:center">الكمية</th>
              <th style="text-align:center">السعر</th>
              <th style="text-align:center">المجموع</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>باقة الإنترنت - ${subscription?.speed || 4} ميغابت/ثانية</td>
              <td style="text-align:center">1 شهر</td>
              <td style="text-align:center">${subscription?.price || '250,000 ل.س'}</td>
              <td style="text-align:center">${invoice.amount}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3" style="text-align:right; font-weight:bold">المجموع الكلي:</td>
              <td style="text-align:center; font-weight:bold">${invoice.amount}</td>
            </tr>
          </tfoot>
        </table>
        <div class="footer">
          <p><strong>ملاحظات:</strong></p>
          <ul>
            <li>الدفع خلال 7 أيام من تاريخ الاستحقاق (${new Date(invoice.dueDate).toLocaleDateString('ar-SA')})</li>
            <li>في حال التأخير، سيتم تعليق الخدمة تلقائيًا</li>
            <li>للاستفسار: عبر واتساب الدعم</li>
          </ul>
        </div>
        <div style="margin-top: 40px; text-align: center; font-size: 0.8em; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 10px;">
          <p>© 2025 INFININET. جميع الحقوق محفوظة.</p>
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 1000);
  };

  const handleReportOutage = () => {
    const description = prompt('يرجى وصف الانقطاع بدقة:\n- الموقع\n- الوقت التقريبي\n- نوع المشكلة (انقطاع كامل، بطء، ...)');
    if (description && description.trim().length > 10) {
      alert('✅ تم إرسال بلاغ الانقطاع بنجاح.\nسيتواصل معك فريق الدعم خلال 24 ساعة.');
    } else {
      alert('⚠️ يرجى كتابة وصف مفصل (لا يقل عن 10 أحرف).');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <p className="mt-2 text-gray-600">جارٍ تحميل بيانات حسابك...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      {/* شريط علوي */}
      <header className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white shadow-lg">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="bg-white text-blue-600 w-10 h-10 rounded-full flex items-center justify-center font-bold text-xl">I</div>
            <h1 className="text-xl font-bold tracking-wide">INFININET</h1>
          </div>
          <div className="flex items-center space-x-4 space-x-reverse text-sm">
            <span>مرحبًا، {user?.name}</span>
            <button 
              onClick={() => {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = '/';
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
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* الشريط الجانبي */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-5 sticky top-6 border border-gray-100">
              <div className="text-center mb-6">
                <div className="mx-auto bg-gradient-to-br from-blue-500 to-indigo-600 text-white w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold">
                  {user?.name?.charAt(0) || 'ع'}
                </div>
                <h3 className="font-bold text-gray-800 mt-3 text-lg">{user?.name}</h3>
                <p className="text-sm text-gray-600 mt-1">{user?.phone}</p>
                <p className="text-xs text-gray-500">{user?.region}</p>
              </div>
              
              <nav className="space-y-1">
                <button type="button" className="block w-full text-left bg-blue-50 text-blue-700 px-4 py-3 rounded-xl font-medium flex items-center space-x-2 space-x-reverse">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  لوحة التحكم
                </button>
                <button type="button" className="block w-full text-left text-gray-700 hover:bg-gray-50 px-4 py-3 rounded-xl flex items-center space-x-2 space-x-reverse">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  الفواتير
                </button>
                <button type="button" className="block w-full text-left text-gray-700 hover:bg-gray-50 px-4 py-3 rounded-xl flex items-center space-x-2 space-x-reverse">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  الاشتراكات
                </button>
                <button type="button" className="block w-full text-left text-gray-700 hover:bg-gray-50 px-4 py-3 rounded-xl flex items-center space-x-2 space-x-reverse">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m5.656 5.656L5.636 18.364" />
                  </svg>
                  الدعم الفني
                </button>
              </nav>

              <div className="mt-8 pt-6 border-t border-gray-100">
                <h4 className="font-medium text-gray-700 mb-3">تواصل معنا</h4>
                <div className="flex justify-center space-x-4 space-x-reverse">
                  <div className="bg-blue-100 w-10 h-10 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 text-sm font-bold">W</span>
                  </div>
                  <div className="bg-green-100 w-10 h-10 rounded-full flex items-center justify-center">
                    <span className="text-green-600 text-sm font-bold">F</span>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2 text-center">واتساب / فيسبوك</p>
              </div>
            </div>
          </div>

          {/* المحتوى الرئيسي */}
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-2xl shadow-xl p-6 text-white">
              <h2 className="text-2xl font-bold mb-4 flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
                ملخّص حسابك
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-black bg-opacity-20 p-4 rounded-xl">
                  <p className="text-blue-100 text-sm">الحالة</p>
                  <p className={`text-xl font-bold ${subscription?.status === 'نشط' ? 'text-green-300' : 'text-yellow-300'}`}>
                    {subscription?.status || '---'}
                  </p>
                </div>
                <div className="bg-black bg-opacity-20 p-4 rounded-xl">
                  <p className="text-blue-100 text-sm">السرعة</p>
                  <p className="text-xl font-bold">{subscription?.speed || '---'} Mbps</p>
                </div>
                <div className="bg-black bg-opacity-20 p-4 rounded-xl">
                  <p className="text-blue-100 text-sm">التاريخ</p>
                  <p className="text-xl font-bold">
                    {subscription?.startDate 
                      ? new Date(subscription.startDate).toLocaleDateString('ar-SA') 
                      : '---'}
                  </p>
                </div>
                <div className="bg-black bg-opacity-20 p-4 rounded-xl">
                  <p className="text-blue-100 text-sm">ينتهي في</p>
                  <p className="text-xl font-bold text-red-200">
                    {subscription?.endDate 
                      ? new Date(subscription.endDate).toLocaleDateString('ar-SA') 
                      : '---'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
              <div className="flex justify-between items-center mb-5">
                <h2 className="text-xl font-bold text-gray-800 flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 ml-2 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  الفواتير الأخيرة
                </h2>
                <button className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center">
                  عرض الكل
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
              
              {invoices.length === 0 ? (
                <p className="text-gray-500 text-center py-4">لا توجد فواتير حالياً</p>
              ) : (
                <div className="space-y-3">
                  {invoices.map((inv) => (
                    <div 
                      key={inv.id} 
                      className="flex justify-between items-center p-4 border border-gray-200 rounded-xl hover:shadow-md transition"
                    >
                      <div>
                        <p className="font-medium text-gray-800">{inv.month}</p>
                        <p className="text-sm text-gray-600">
                          الحالة: 
                          <span className={`mr-1 font-medium ${
                            inv.status === 'مدفوع' ? 'text-green-600' : 
                            inv.status === 'مستحق' ? 'text-blue-600' : 'text-red-600'
                          }`}>
                            {inv.status}
                          </span>
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-900">{inv.amount}</p>
                        <button 
                          onClick={() => generateInvoicePDF(inv)}
                          className="mt-2 text-xs bg-green-100 text-green-700 px-3 py-1.5 rounded-lg hover:bg-green-200 font-medium transition flex items-center"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                          </svg>
                          طباعة الفاتورة
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-red-50 border border-red-200 rounded-2xl p-5 hover:bg-red-100 transition">
                <div className="flex items-start">
                  <div className="bg-red-100 p-2 rounded-lg mt-1 ml-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-bold text-red-800 text-lg">🚨 إبلاغ عن انقطاع</h3>
                    <p className="text-red-700 text-sm mt-2 mb-4">
                      هل تواجه مشكلة في الاتصال؟ أبلغنا فورًا وسنحل المشكلة خلال 24 ساعة.
                    </p>
                    <button 
                      onClick={handleReportOutage}
                      className="bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-lg font-medium w-full transition shadow"
                    >
                      أبلغ الآن
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 hover:bg-blue-100 transition">
                <div className="flex items-start">
                  <div className="bg-blue-100 p-2 rounded-lg mt-1 ml-3">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-bold text-blue-800 text-lg">📞 دعم فني 24/7</h3>
                    <p className="text-blue-700 text-sm mt-2 mb-4">
                      واتساب: <strong className="font-mono">+963 9XX XXX XXX</strong>
                    </p>
                    <button 
                      onClick={() => window.open('https://wa.me/9639XXXXXXXX', '_blank')}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-lg font-medium w-full transition shadow"
                    >
                      تواصل عبر واتساب
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* التذييل */}
      <footer className="bg-gray-800 text-white py-8 mt-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="mb-6 md:mb-0 text-center md:text-right">
              <div className="flex items-center justify-center md:justify-end space-x-2 space-x-reverse">
                <div className="bg-blue-600 w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm">I</div>
                <span className="font-bold text-xl">INFININET</span>
              </div>
              <p className="text-gray-400 mt-2 text-sm max-w-md">
                مزود خدمة واي فاي خارجي عالي السرعة في سوريا
              </p>
            </div>
            
            <div className="text-center">
              <p className="text-gray-400 text-sm mb-3">تابعنا عبر رموز الاستجابة السريعة</p>
              <div className="flex justify-center space-x-4 space-x-reverse">
                <div className="bg-white p-2 rounded-lg">
                  <img 
                    src="/qrcodes/qr_whatsapp.png" 
                    alt="واتساب الدعم" 
                    className="w-16 h-16 object-contain"
                    onError={(e) => e.target.style.display = 'none'}
                  />
                  <p className="text-xs text-gray-600 mt-1">واتساب</p>
                </div>
                <div className="bg-white p-2 rounded-lg">
                  <img 
                    src="/qrcodes/qr_facebook.png" 
                    alt="فيسبوك" 
                    className="w-16 h-16 object-contain"
                    onError={(e) => e.target.style.display = 'none'}
                  />
                  <p className="text-xs text-gray-600 mt-1">فيسبوك</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-gray-700 text-center">
            <button
              onClick={() => {
                const container = document.createElement('div');
                container.innerHTML = `
                  <div style="position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;z-index:1000;">
                    <div style="background:white;border-radius:12px;padding:24px;width:90%;max-width:400px;box-shadow:0 10px 25px rgba(0,0,0,0.2);">
                      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
                        <h3 style="font-weight:bold;color:#1e40af;margin:0;">تغيير كلمة المرور</h3>
                        <button id="close-btn" style="background:none;border:none;font-size:20px;cursor:pointer;">&times;</button>
                      </div>
                      <div style="space-y:16px;">
                        <div><label style="display:block;margin-bottom:6px;font-weight:500;">الكلمة الحالية</label><input id="current" type="password" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:8px;font-size:16px;" placeholder="أدخل الكلمة الحالية" /></div>
                        <div><label style="display:block;margin-bottom:6px;font-weight:500;">الكلمة الجديدة</label><input id="new" type="password" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:8px;font-size:16px;" placeholder="أدخل الكلمة الجديدة" /></div>
                        <div><label style="display:block;margin-bottom:6px;font-weight:500;">تأكيد الكلمة الجديدة</label><input id="confirm" type="password" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:8px;font-size:16px;" placeholder="أعد إدخال الكلمة الجديدة" /></div>
                        <div style="display:flex;gap:10px;margin-top:20px;">
                          <button id="save-btn" style="flex:1;background:#1e40af;color:white;border:none;padding:12px;border-radius:8px;font-weight:bold;">تأكيد التغيير</button>
                          <button id="cancel-btn" style="flex:1;background:#e2e8f0;color:#4b5563;border:none;padding:12px;border-radius:8px;font-weight:bold;">إلغاء</button>
                        </div>
                      </div>
                    </div>
                  </div>
                `;
                document.body.appendChild(container);
                const removeModal = () => document.body.removeChild(container);
                container.querySelector('#close-btn').onclick = removeModal;
                container.querySelector('#cancel-btn').onclick = removeModal;
                container.querySelector('#save-btn').onclick = async () => {
                  const current = container.querySelector('#current').value;
                  const newPassword = container.querySelector('#new').value;
                  const confirm = container.querySelector('#confirm').value;
                  if (!current || !newPassword || !confirm) return alert('⚠️ يرجى ملء جميع الحقول.');
                  if (newPassword !== confirm) return alert('❌ كلمتا المرور غير متطابقتين.');
                  if (newPassword.length < 6) return alert('⚠️ كلمة المرور الجديدة يجب أن تحتوي على 6 أحرف على الأقل.');
                  try {
                    const token = localStorage.getItem('token');
                    const res = await fetch('http://localhost:5000/api/client/change-password', {
                      method: 'POST',
                      headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                      body: JSON.stringify({ currentPassword: current, newPassword, confirmPassword: confirm })
                    });
                    const data = await res.json();
                    if (res.ok) {
                      removeModal();
                      alert('✅ ' + data.message);
                      localStorage.removeItem('token');
                      localStorage.removeItem('user');
                      window.location.href = '/';
                    } else {
                      alert('❌ ' + data.error);
                    }
                  } catch (err) {
                    alert('❌ خطأ في الاتصال بالخادم.');
                  }
                };
              }}
              className="text-blue-400 hover:text-blue-300 text-sm font-medium flex items-center justify-center mx-auto"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              تغيير كلمة المرور
            </button>
          </div>
          
          <div className="mt-6 text-gray-500 text-sm">
            <p>© 2025 INFININET — جميع الحقوق محفوظة.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default ClientDashboard;