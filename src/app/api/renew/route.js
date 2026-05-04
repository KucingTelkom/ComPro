import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(request) {
  try {
    const formData = await request.formData();
    const studentId = formData.get('student_id');
    const programId = formData.get('program_id');
    const paymentProof = formData.get('payment_proof');

    if (!studentId || !programId || !paymentProof) {
      return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // 1. Upload file ke storage
    const fileExt = paymentProof.name.split('.').pop();
    const fileName = `${Date.now()}-renewal-${Math.random().toString(36).substring(7)}.${fileExt}`;

    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('payment')
      .upload(fileName, paymentProof);

    if (uploadError) {
      console.error('Storage error:', uploadError);
      return NextResponse.json({ error: 'Gagal upload file pembayaran: ' + uploadError.message }, { status: 500 });
    }

    const { data: urlData } = supabase.storage
      .from('payment')
      .getPublicUrl(fileName);

    // 2. Insert renewal
    const { error: insertError } = await supabase
      .from('renewals')
      .insert({
        student_id: parseInt(studentId),
        program_id: parseInt(programId),
        requested_sessions: formData.get('requested_sessions') ? parseInt(formData.get('requested_sessions')) : null,
        payment_proof_url: urlData.publicUrl,
        status: 'pending'
      });

    if (insertError) {
      console.error('Insert renewal error:', insertError);
      return NextResponse.json({ error: 'Gagal menyimpan data perpanjangan' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Berhasil' });
  } catch (error) {
    console.error('Renew error:', error);
    return NextResponse.json({ error: 'Terjadi kesalahan internal' }, { status: 500 });
  }
}
