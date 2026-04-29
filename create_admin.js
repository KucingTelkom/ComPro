require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function createAdmin() {
  console.log('Membuat akun admin...');
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email: 'admin@lamasia.id',
    password: 'admin123',
    email_confirm: true,
    user_metadata: { name: 'Admin La Masia' }
  });

  if (authError) {
    if (authError.message.includes('already exists')) {
      console.log('User admin sudah ada di auth.users. Melewati langkah pembuatan akun.');
      // kita perlu mengambil id admin untuk insert ke public.users jika belum ada
      const { data: { users } } = await supabase.auth.admin.listUsers();
      const adminUser = users.find(u => u.email === 'admin@lamasia.id');
      if (adminUser) {
        await insertPublicUser(adminUser.id);
      }
    } else {
      console.error('Error saat membuat auth user:', authError.message);
    }
    return;
  }

  console.log('Akun auth.user admin berhasil dibuat dengan ID:', authData.user.id);
  await insertPublicUser(authData.user.id);
}

async function insertPublicUser(userId) {
  const { error: insertError } = await supabase.from('users').insert({
    id: userId,
    name: 'Admin La Masia',
    email: 'admin@lamasia.id',
    role: 'admin'
  });

  if (insertError) {
    if (insertError.message.includes('duplicate key')) {
       console.log('Admin sudah ada di tabel public.users.');
    } else {
       console.error('Error saat insert ke public.users:', insertError.message);
    }
  } else {
    console.log('Admin berhasil ditambahkan ke tabel public.users!');
  }
}

createAdmin();
