// backend/server.js — النسخة النهائية: دعم المدير + الفني + العميل
const express = require('express');
const cors = require('cors');
const { Client } = require('pg');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const XLSX = require('xlsx');

const app = express();
const PORT = 5000;

const db = new Client({
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: 'MAYal123456789',
  database: 'INFINI_DB'
});

db.connect().then(() => console.log('✅ الاتصال بقاعدة البيانات ناجح'));

app.use(cors());

// ✅ إصلاح مشكلة JSON — بدون express.json()
app.use((req, res, next) => {
  if (req.method === 'POST' && req.headers['content-type']?.includes('application/json')) {
    let data = '';
    req.on('data', chunk => data += chunk);
    req.on('end', () => {
      try {
        req.body = JSON.parse(data);
        next();
      } catch (e) {
        res.status(400).json({ error: 'بيانات JSON غير صالحة' });
      }
    });
  } else {
    next();
  }
});

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'لا يوجد رمز مصادقة' });
  jwt.verify(token, 'infini_secret_2025', (err, user) => {
    if (err) return res.status(403).json({ error: 'رمز مصادقة غير صالح' });
    req.user = user;
    next();
  });
};

// ✅ تسجيل الدخول — مع first_login_done
app.post('/api/login', async (req, res) => {
  const { phone, password } = req.body;
  try {
    if (!phone || !password) return res.status(400).json({ error: 'الجوال وكلمة المرور مطلوبان' });
    const cleanInput = phone.replace(/\D/g, '').replace(/^0+/, '').slice(-9);
    if (cleanInput.length < 6) return res.status(400).json({ error: 'رقم الجوال غير صالح' });

    const result = await db.query(
      `SELECT id, first_name, last_name, phone, role, password_hash, first_login_done 
       FROM users WHERE clean_phone(phone) = $1`, [cleanInput]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'المستخدم غير موجود' });

    const user = result.rows[0];
    const isMatch = user.password_hash ? await bcrypt.compare(password, user.password_hash) : false;
    if (!isMatch) return res.status(401).json({ error: 'كلمة المرور غير صحيحة' });

    const token = jwt.sign({ id: user.id, phone: user.phone, role: user.role }, 'infini_secret_2025', { expiresIn: '24h' });

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: `${user.first_name} ${user.last_name}`.trim(),
        phone: user.phone,
        role: user.role,
        firstLoginDone: user.first_login_done
      }
    });
  } catch (err) {
    console.error('❌ خطأ في تسجيل الدخول:', err);
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

// ✅ جلب بيانات العميل
app.get('/api/client/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const userRes = await db.query(`SELECT id, first_name, last_name, phone, address, region, first_login_done FROM users WHERE id = $1`, [userId]);
    if (userRes.rows.length === 0) return res.status(404).json({ error: 'المستخدم غير موجود' });
    const user = userRes.rows[0];

    const subsRes = await db.query(`
      SELECT s.start_date, s.end_date, s.status, p.speed_mbps, p.price_lira
      FROM subscriptions s JOIN packages p ON s.package_id = p.id
      WHERE s.user_id = $1 ORDER BY s.start_date DESC LIMIT 1`, [userId]
    );
    const subscription = subsRes.rows[0] || null;

    const invRes = await db.query(`
      SELECT i.id, i.amount, i.due_date, i.status, TO_CHAR(i.due_date, 'Month YYYY') AS month_name
      FROM invoices i JOIN subscriptions s ON i.subscription_id = s.id
      WHERE s.user_id = $1 ORDER BY i.due_date DESC LIMIT 3`, [userId]
    );

    const invoices = invRes.rows.map(inv => ({
      id: inv.id,
      month: inv.month_name.trim(),
      amount: new Intl.NumberFormat('ar-SY', { style: 'currency', currency: 'SYP' }).format(inv.amount).replace('SYP', 'ل.س'),
      status: inv.status,
      dueDate: inv.due_date
    }));

    res.json({
      success: true,
      user: {
        id: user.id,
        name: `${user.first_name} ${user.last_name}`.trim(),
        phone: user.phone || 'غير متوفر',
        address: user.address || 'غير متوفر',
        region: user.region || 'غير متوفر',
        firstLoginDone: user.first_login_done
      },
      subscription: subscription ? {
        id: subscription.id,
        speed: subscription.speed_mbps,
        price: new Intl.NumberFormat('ar-SY', { style: 'currency', currency: 'SYP' }).format(subscription.price_lira).replace('SYP', 'ل.س'),
        startDate: subscription.start_date,
        endDate: subscription.end_date,
        status: subscription.status === 'active' ? 'نشط' : subscription.status === 'expired' ? 'منتهٍ' : 'معلّق'
      } : null,
      invoices
    });
  } catch (err) {
    console.error('❌ خطأ في جلب بيانات العميل:', err);
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

// ✅ Admin & Technician: جلب بلاغات الانقطاع
app.get('/api/technician/outages', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'technician') {
      return res.status(403).json({ error: 'غير مسموح بالوصول' });
    }

    const { status = '', region = '', priority = '' } = req.query;

    let query = `
      SELECT o.id, u.first_name, u.last_name, u.phone, u.region, u.address,
             o.description, o.created_at, o.status, o.priority
      FROM outages o
      JOIN users u ON o.user_id = u.id
      WHERE o.status != 'resolved'
    `;

    const params = [];
    let i = 1;

    if (status) { query += ` AND o.status = $${i++}`; params.push(status); }
    if (region) { query += ` AND u.region ILIKE $${i++}`; params.push(`%${region}%`); }
    if (priority) { query += ` AND o.priority = $${i++}`; params.push(priority); }

    query += ' ORDER BY o.priority DESC, o.created_at ASC';

    const result = await db.query(query, params);

    const outages = result.rows.map(row => ({
      id: row.id,
      client: `${row.first_name} ${row.last_name}`,
      phone: row.phone,
      region: row.region,
      address: row.address,
      description: row.description,
      createdAt: new Date(row.created_at).toLocaleString('ar-SA'),
      status: row.status,
      priority: row.priority
    }));

    res.json({ success: true, outages });
  } catch (err) {
    console.error('❌ خطأ في جلب بلاغات الانقطاع:', err);
    res.status(500).json({ error: 'فشل في جلب البلاغات' });
  }
});

// ✅ Technician: تحديث حالة البلاغ
app.put('/api/technician/outages/:id', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'technician' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'غير مسموح بالتعديل' });
    }

    const { id } = req.params;
    const { status } = req.body;

    if (!status || !['pending', 'in_progress', 'resolved'].includes(status)) {
      return res.status(400).json({ error: 'حالة غير صالحة' });
    }

    await db.query(
      `UPDATE outages SET status = $1, resolved_at = NOW() WHERE id = $2 AND status != 'resolved'`,
      [status, id]
    );

    res.json({ success: true, message: 'تم تحديث حالة البلاغ بنجاح' });
  } catch (err) {
    console.error('❌ خطأ في تحديث البلاغ:', err);
    res.status(500).json({ error: 'فشل في التحديث' });
  }
});

// ✅ Admin & Technician: تصدير بلاغات اليوم
app.get('/api/technician/export-today', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'technician') {
      return res.status(403).json({ error: 'غير مسموح بالوصول' });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const result = await db.query(`
      SELECT 
        u.first_name AS "الاسم",
        u.last_name AS "الكنية",
        u.phone AS "الجوال",
        u.region AS "المنطقة",
        u.address AS "العنوان",
        o.description AS "وصف الانقطاع",
        o.priority AS "الأولوية",
        o.status AS "الحالة",
        o.created_at AS "وقت البلاغ"
      FROM outages o
      JOIN users u ON o.user_id = u.id
      WHERE o.created_at >= $1
      ORDER BY o.priority DESC, o.created_at ASC
    `, [today]);

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(result.rows);
    XLSX.utils.book_append_sheet(wb, ws, 'بلاغات اليوم');
    const excelBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    res.setHeader('Content-Disposition', 'attachment; filename="بلاغات_اليوم.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(excelBuffer);
  } catch (err) {
    console.error('❌ خطأ في تصدير بلاغات اليوم:', err);
    res.status(500).json({ error: 'فشل في التصدير' });
  }
});

// ✅ Admin: جلب العملاء — مع دعم only_valid
app.get('/api/admin/clients', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'غير مسموح بالوصول' });

    const { search = '', region = '', status = '', speed = '', only_valid = 'false' } = req.query;

    let query = `
      SELECT u.id, u.first_name, u.last_name, u.phone, u.region, u.address,
             s.status AS subscription_status, s.start_date, s.end_date, p.speed_mbps, p.price_lira
      FROM users u
      LEFT JOIN subscriptions s ON u.id = s.user_id
      LEFT JOIN packages p ON s.package_id = p.id
      WHERE u.role = 'client'
    `;

    if (only_valid === 'true') {
      query += ` AND u.phone IS NOT NULL AND u.phone != '' AND u.first_name IS NOT NULL AND u.first_name != ''`;
    }

    const params = [];
    let i = 1;

    if (search) { query += ` AND (u.first_name ILIKE $${i} OR u.last_name ILIKE $${i} OR u.phone ILIKE $${i})`; params.push(`%${search}%`); i++; }
    if (region) { query += ` AND u.region ILIKE $${i}`; params.push(`%${region}%`); i++; }
    if (status) { query += ` AND s.status = $${i}`; params.push(status); i++; }
    if (speed) { query += ` AND p.speed_mbps = $${i}`; params.push(parseInt(speed)); i++; }

    query += ' ORDER BY u.id DESC';

    const result = await db.query(query, params);
    const clients = result.rows.map(row => ({
      id: row.id,
      name: `${row.first_name} ${row.last_name}`,
      phone: row.phone,
      region: row.region,
      address: row.address,
      status: row.subscription_status || '---',
      startDate: row.start_date ? new Date(row.start_date).toLocaleDateString('ar-SA') : '---',
      endDate: row.end_date ? new Date(row.end_date).toLocaleDateString('ar-SA') : '---',
      speed: row.speed_mbps || '---',
      price: row.price_lira ? new Intl.NumberFormat('ar-SY', { style: 'currency', currency: 'SYP' }).format(row.price_lira).replace('SYP', 'ل.س') : '---'
    }));

    res.json({ success: true, clients });
  } catch (err) {
    console.error('❌ خطأ في جلب بيانات المدير:', err);
    res.status(500).json({ error: 'خطأ في الخادم' });
  }
});

// ✅ Admin: تعديل عميل
app.put('/api/admin/clients/:id', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'غير مسموح بالوصول' });

    const { id } = req.params;
    const { firstName, lastName, phone, region, endDate, speed } = req.body;

    if (!firstName || !phone || !region) return res.status(400).json({ error: 'الاسم، الجوال، والمنطقة مطلوبة' });

    const pkgId = { '1':1, '2':2, '3':3, '4':4, '5':4, '6':4, '8':5, '16':6, '32':7 }[String(speed)] || 4;

    await db.query(
      `UPDATE users SET first_name = $1, last_name = $2, phone = $3, region = $4 WHERE id = $5`,
      [firstName, lastName, phone, region, id]
    );

    await db.query(
      `UPDATE subscriptions SET package_id = $1, end_date = $2 WHERE user_id = $3`,
      [pkgId, endDate, id]
    );

    res.json({ success: true, message: 'تم التعديل بنجاح' });
  } catch (err) {
    console.error('❌ خطأ في تعديل العميل:', err);
    res.status(500).json({ error: 'فشل في التعديل' });
  }
});

// ✅ Admin: حذف عميل
app.delete('/api/admin/clients/:id', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'غير مسموح بالوصول' });
    const { id } = req.params;
    await db.query('DELETE FROM users WHERE id = $1', [id]);
    res.json({ success: true, message: 'تم الحذف بنجاح' });
  } catch (err) {
    console.error('❌ خطأ في حذف العميل:', err);
    res.status(500).json({ error: 'فشل في الحذف' });
  }
});

// ✅ Admin: تصدير Excel
app.get('/api/admin/export-clients', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'غير مسموح بالوصول' });

    const { only_valid = 'false' } = req.query;

    let query = `
      SELECT u.first_name AS "الاسم", u.last_name AS "الكنية", u.phone AS "رقم الجوال",
             u.region AS "المنطقة", u.address AS "العنوان", s.status AS "حالة الاشتراك",
             s.start_date AS "تاريخ البدء", s.end_date AS "تاريخ الانتهاء",
             p.speed_mbps AS "السرعة (م.ب.ت)", p.price_lira AS "السعر (ل.س)"
      FROM users u
      LEFT JOIN subscriptions s ON u.id = s.user_id
      LEFT JOIN packages p ON s.package_id = p.id
      WHERE u.role = 'client'
    `;

    if (only_valid === 'true') {
      query += ` AND u.phone IS NOT NULL AND u.phone != '' AND u.first_name IS NOT NULL AND u.first_name != ''`;
    }

    query += ' ORDER BY u.id DESC';

    const result = await db.query(query);
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(result.rows);
    XLSX.utils.book_append_sheet(wb, ws, 'العملاء');
    const excelBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    
    res.setHeader('Content-Disposition', 'attachment; filename="INFININET_العملاء.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(excelBuffer);
  } catch (err) {
    console.error('❌ خطأ في تصدير Excel:', err);
    res.status(500).json({ error: 'فشل في التصدير' });
  }
});

// ✅ إنشاء جدول outages إذا لم يكن موجودًا (مرة واحدة)
(async () => {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS outages (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        description TEXT NOT NULL,
        status VARCHAR(20) DEFAULT 'pending',
        priority VARCHAR(10) DEFAULT 'medium',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        resolved_at TIMESTAMPTZ
      );
    `);
    console.log('✅ جدول outages جاهز');
  } catch (err) {
    console.error('❌ فشل إنشاء جدول outages:', err);
  }
})();

app.listen(PORT, () => {
  console.log(`🚀 الخادم يعمل على http://localhost:${PORT}`);
});