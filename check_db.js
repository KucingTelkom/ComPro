const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function check() {
  const { data: reg, error: regError } = await supabase.from('registrations').select('*').limit(1);
  console.log('Registrations columns:', reg ? Object.keys(reg[0] || {}) : 'Error or empty');
  
  const { data: ren, error: renError } = await supabase.from('renewals').select('*').limit(1);
  console.log('Renewals columns:', ren ? Object.keys(ren[0] || {}) : 'Error or empty');
}

check();
