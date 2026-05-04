import { createClient } from '@supabase/supabase-js';

export async function POST(req) {
  try {
    const formData = await req.formData();
    
    const fullName = formData.get('fullName');
    const email = formData.get('email');
    const phone = formData.get('phone');
    const programId = formData.get('programId');
    const file = formData.get('file');

    if (!fullName || !email || !phone || !programId || !file) {
      return Response.json({ error: 'Lengkapi semua data' }, { status: 400 });
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // upload file
    const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '')}`;

    const { error: uploadError } = await supabase.storage
      .from('payment')
      .upload(fileName, await file.arrayBuffer(), {
          contentType: file.type,
      });

    if (uploadError) {
      return Response.json({ error: uploadError.message }, { status: 500 });
    }

    const fileUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/payment/${fileName}`;

    // insert ke database
    const { error } = await supabase.from('registrations').insert({
      full_name: fullName,
      email: email,
      phone: phone,
      program_id: parseInt(programId),
      requested_sessions: formData.get('requestedSessions') ? parseInt(formData.get('requestedSessions')) : null,
      payment_proof_url: fileUrl,
      status: 'pending',
    });

    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }

    return Response.json({ message: 'Berhasil mendaftar' });
  } catch (error) {
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
