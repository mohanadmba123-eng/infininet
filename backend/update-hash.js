// update-hash.js — تعيين كلمة مرور 123456 لجميع الأدوار
const { Client } = require('pg');
const bcrypt = require('bcrypt');

const db = new Client({
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: 'MAYal123456789',
  database: 'INFINI_DB'
});

async function updateHashes() {
  await db.connect();
  console.log('✅ متصل بقاعدة البيانات');

  const hash = await bcrypt.hash('123456', 10);
  console.log('\n✅ التشفير الصحيح لـ 123456 هو:');
  console.log(hash);

  // ✅ تحديث جميع الحسابات (مدير، فني، عميل)
  const result = await db.query(
    `UPDATE users 
     SET password_hash = $1 
     WHERE role IN ('admin', 'technician', 'client')`,
    [hash]
  );

  console.log(`\n✅ تم تحديث ${result.rowCount} حساب(ات) بنجاح`);
  await db.end();
}

updateHashes().catch(err => {
  console.error('❌ خطأ:', err);
  process.exit(1);
});