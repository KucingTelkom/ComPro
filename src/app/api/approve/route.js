import { createClient } from '@supabase/supabase-js';

// Fungsi untuk generate password yang lebih mudah (contoh: lamasia123, siswa456)
function generatePassword() {
  const randomNum = Math.floor(100 + Math.random() * 900); // 3 digit angka acak
  return `siswa${randomNum}`;
}

export async function POST(req) {
  try {
    const { id } = await req.json();

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // Ambil data registrasi
    const { data: reg, error: regError } = await supabase
      .from('registrations')
      .select('*, programs(total_sessions)')
      .eq('id', id)
      .single();

    if (regError || !reg) {
      return Response.json({ error: 'Data registrasi tidak ditemukan' }, { status: 404 });
    }

    if (reg.status === 'approved') {
      return Response.json({ error: 'Pendaftaran ini sudah disetujui sebelumnya' }, { status: 400 });
    }

    // Generate random password
    const generatedPassword = generatePassword();

    // Buat akun di auth.users menggunakan admin API
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: reg.email,
      password: generatedPassword,
      email_confirm: true,
      user_metadata: { name: reg.full_name }
    });

    if (authError) {
      return Response.json({ error: authError.message }, { status: 500 });
    }

    const userId = authData.user.id;

    // Masukkan ke public.users
    await supabase.from('users').insert({
      id: userId,
      name: reg.full_name,
      email: reg.email,
      phone: reg.phone,
      role: 'student'
    });

    // Masukkan ke public.students dengan sisa sesi sesuai program atau request custom
    const totalSessions = reg.requested_sessions || reg.programs?.total_sessions || 0;
    await supabase.from('students').insert({
      user_id: userId,
      program_id: reg.program_id,
      remaining_sessions: totalSessions
    });

    // Update status registrations
    await supabase
      .from('registrations')
      .update({ status: 'approved' })
      .eq('id', id);

    return Response.json({ 
      message: 'Siswa berhasil disetujui dan akun dibuat',
      email: reg.email,
      password: generatedPassword 
    });

  } catch (error) {
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
