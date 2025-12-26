// ✅ etl.js — معدّل ليدعم الجوال كمعرّف رئيسي
const XLSX = require('xlsx');
const { Client } = require('pg');

const dbConfig = {
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: 'MAYal123456789', // ← غيّره إلى كلمة المرور الصحيحة
  database: 'INFINI_DB'
};

function serialToDate(serial) {
  const base = new Date('1899-12-30T00:00:00Z');
  const date = new Date(base.getTime() + serial * 24 * 60 * 60 * 1000);
  if (serial < 60) date.setDate(date.getDate() - 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function cleanDate(raw) {
  if (!raw && raw !== 0) return null;
  const s = String(raw).trim();
  if (s === '') return null;
  const num = parseFloat(s);
  if (!isNaN(num) && num > 366 && num < 100000) return serialToDate(num);
  let [d, m, y] = s.split(/[/\-.]/).map(x => parseInt(x, 10)).filter(x => !isNaN(x));
  if (!d || !m) return null;
  if (y < 100) y += 2000;
  if (y > 2100) y = 2025;
  if (m < 1) m = 1;
  if (m > 12) m = 12;
  const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0) daysInMonth[1] = 29;
  if (d > daysInMonth[m - 1]) d = daysInMonth[m - 1];
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function cleanNationalId(raw) {
  if (!raw) return null;
  const digits = String(raw).replace(/[^\d]/g, '');
  return digits === '' ? String(raw).trim() : digits;
}

// ✅ دالة مُحدّثة: إنشاء بريد من رقم الجوال
function generateEmailFromPhone(phone, firstName = 'عميل') {
  if (!phone) {
    return `${Date.now()}@infini.com`;
  }
  // تنظيف الرقم: إزالة كل ما ليس رقمًا، واستخراج آخر 9 أرقام
  const clean = phone.replace(/\D/g, '');
  const last9 = clean.slice(-9).padStart(9, '0');
  return `0${last9}@infini.com`.toLowerCase();
}

function getPackageId(speed) {
  const map = { 1:1, 2:2, 3:3, 4:4, 5:4, 6:4, 8:5, 16:6, 32:7 };
  const n = parseInt(speed);
  return map[n] || 4;
}

async function runETL() {
  console.log('🚀 بدء معالجة ملف Excel...');
  const client = new Client(dbConfig);
  try {
    await client.connect();
    console.log('✅ الاتصال ناجح.');

    const wb = XLSX.readFile('ملف العقود للمبرمج.xlsx');
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    const data = rows.slice(1).filter(r => r && r.length >= 12 && r[0] && r[0].trim());

    let users = 0, subs = 0, errors = [];

    for (let i = 0; i < data.length; i++) {
      const r = data[i];
      try {
        const firstName = String(r[0]).trim();
        const lastName = String(r[1]).trim() || 'مجهول';
        const natId = cleanNationalId(r[5]);
        const phone = String(r[6]).trim();
        const region = String(r[7]).trim();
        const address = String(r[8]).trim();
        const startDate = cleanDate(r[9]);
        const endDate = cleanDate(r[10]);
        const speed = r[11];

        if (!firstName) continue;
        if (!startDate || !endDate) {
          errors.push(`السطر ${i+2}: تواريخ ناقصة — تخطي`);
          continue;
        }
        if (!phone) {
          errors.push(`السطر ${i+2}: رقم الجوال مطلوب — تخطي`);
          continue;
        }

        // ✅ توليد البريد من رقم الجوال (ليس من الاسم)
        const email = generateEmailFromPhone(phone, firstName);
        const pkgId = getPackageId(speed);

        const u = await client.query(
          `INSERT INTO users (first_name, last_name, national_id, phone, email, address, region)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           ON CONFLICT (phone) DO UPDATE SET updated_at = NOW()
           RETURNING id`,
          [firstName, lastName, natId, phone, email, address, region]
        );
        const userId = u.rows[0].id;
        if (u.command === 'INSERT') users++;

        await client.query(
          `INSERT INTO subscriptions (user_id, package_id, start_date, end_date)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT DO NOTHING`,
          [userId, pkgId, startDate, endDate]
        );
        subs++;

      } catch (e) {
        errors.push(`السطر ${i+2}: ${e.message}`);
      }
    }

    console.log(`✅ ${users} عميل`);
    console.log(`✅ ${subs} اشتراك`);
    if (errors.length) {
      console.log(`⚠️ ${errors.length} تحذير/خطأ:`);
      errors.slice(0, 5).forEach(e => console.log('  •', e));
      if (errors.length > 5) console.log(`  ... +${errors.length - 5}`);
    } else {
      console.log('🎉 اكتمل التحميل بنجاح!');
    }

  } catch (e) {
    console.error('❌ خطأ:', e);
  } finally {
    await client.end();
    console.log('🔌 الاتصال مغلق.');
  }
}

runETL();