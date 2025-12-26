const bcrypt = require('bcrypt');
const hash = bcrypt.hashSync('123456', 10);
console.log('✅ التشفير الصحيح لـ 123456 هو:');
console.log(hash);
console.log('\n📌 الصق هذه القيمة في استعلام UPDATE في pgAdmin');