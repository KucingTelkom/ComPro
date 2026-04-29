require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function testRole(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (!error) {
    const { data: userData } = await supabase.from('users').select('*').eq('id', data.user.id).single();
    console.log(`Role for ${email}:`, userData?.role);
  }
}

async function run() {
  await testRole('admin@lamasia.id', 'admin123');
  await testRole('joxdo24380@dwseal.com', 'student123'); // if this fails to log in, I'll ignore
}

run();
