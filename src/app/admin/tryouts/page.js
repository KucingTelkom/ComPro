'use client';

import { useState, useEffect } from 'react';
import { getKelasForJenjang, getMataPelajaranList, formatDate } from '@/lib/data';
import { ClipboardList, Plus, X, Pencil, Trash2, Calendar, Clock, BookOpen, Search } from 'lucide-react';
import { createClient } from '@/lib/supabase/browser-client';

export default function AdminTryoutsPage() {
  const [tryouts, setTryouts] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState({
    title: '', jenjang: '', kelas: '', mata_pelajaran: '', program_id: '',
    jumlahSoal: 20, duration_minutes: 45,
    start_time: '', end_time: '', is_active: true, autoSelect: true,
  });

  const kelasOptions = form.jenjang ? getKelasForJenjang(form.jenjang) : [];
  const mapelOptions = form.jenjang ? getMataPelajaranList(form.jenjang) : [];

  const fetchTryouts = async () => {
    setLoading(true);
    const supabase = createClient();

    const { data: progData } = await supabase.from('programs').select('*');
    if (progData) setPrograms(progData);

    const { data: tryoutData } = await supabase.from('tryouts').select('*, exam_questions(count)').order('created_at', { ascending: false });
    if (tryoutData) {
      setTryouts(tryoutData.map(t => ({
        ...t,
        jumlahSoal: t.exam_questions?.[0]?.count || 0
      })));
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchTryouts();
  }, []);

  const resetForm = () => {
    setForm({ title: '', jenjang: '', kelas: '', mata_pelajaran: '', program_id: '', jumlahSoal: 20, duration_minutes: 45, start_time: '', end_time: '', is_active: true, autoSelect: true });
    setEditTarget(null);
    setShowForm(false);
  };

  const handleSave = async () => {
    if (!form.title || !form.jenjang || !form.kelas || !form.start_time || !form.end_time || !form.program_id) return;

    const supabase = createClient();

    const tryoutData = {
      title: form.title,
      program_id: Number(form.program_id),
      jenjang: form.jenjang,
      kelas: Number(form.kelas),
      mata_pelajaran: form.mata_pelajaran,
      duration_minutes: Number(form.duration_minutes),
      start_time: new Date(form.start_time).toISOString(),
      end_time: new Date(form.end_time).toISOString(),
      is_active: form.is_active
    };

    if (editTarget) {
      await supabase.from('tryouts').update(tryoutData).eq('id', editTarget.id);
    } else {
      const { data: newTryout } = await supabase.from('tryouts').insert(tryoutData).select().single();
      if (newTryout && form.autoSelect) {
        // Build query dynamically based on filters
        let query = supabase
          .from('questions')
          .select('id')
          .eq('jenjang', form.jenjang)
          .eq('kelas', Number(form.kelas));

        // Only filter by mata_pelajaran if one was selected
        if (form.mata_pelajaran) {
          query = query.eq('mata_pelajaran', form.mata_pelajaran);
        }

        const { data: bankSoal } = await query.limit(Number(form.jumlahSoal) * 2);

        if (bankSoal && bankSoal.length > 0) {
          const shuffled = bankSoal.sort(() => 0.5 - Math.random()).slice(0, Number(form.jumlahSoal));
          const examQuestions = shuffled.map((q, i) => ({
            tryout_id: newTryout.id,
            question_id: q.id,
            order_num: i + 1
          }));
          await supabase.from('exam_questions').insert(examQuestions);
        } else {
          // Don't block — tryout was created successfully. Just warn via console.
          console.warn('Peringatan: Tidak ada soal di Bank Soal yang sesuai kriteria. Tryout dibuat tanpa soal.');
          // Non-blocking notification via alert after the fact
          setTimeout(() => alert(`Tryout berhasil dibuat!\n\nCatatan: Tidak ada soal di Bank Soal yang cocok dengan filter (Jenjang: ${form.jenjang}, Kelas: ${form.kelas}${form.mata_pelajaran ? ', Mapel: ' + form.mata_pelajaran : ''}). Tambahkan soal ke Bank Soal lalu buat tryout baru, atau tambahkan soal secara manual.`), 100);
        }
      }
    }
    fetchTryouts();
    resetForm();
  };

  const toLocalString = (iso) => {
    if (!iso) return '';
    const date = new Date(iso);
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 16);
  };

  const startEdit = (t) => {
    setEditTarget(t);
    setForm({
      title: t.title, jenjang: t.jenjang, kelas: String(t.kelas), mata_pelajaran: t.mata_pelajaran, program_id: String(t.program_id),
      jumlahSoal: t.jumlahSoal, duration_minutes: t.duration_minutes,
      start_time: toLocalString(t.start_time), end_time: toLocalString(t.end_time),
      is_active: t.is_active, autoSelect: false,
    });
    setShowForm(true);
  };

  const isNowOpen = (t) => {
    const now = new Date();
    return new Date(t.start_time) <= now && now <= new Date(t.end_time);
  };

  return (
    <div className="animate-fadeIn">
      <div className="dashboard-header">
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <ClipboardList size={24} style={{ color: 'var(--primary)' }} /> Manajemen Tryout
          </h1>
          <p>Buat dan kelola tryout berdasarkan jenjang, kelas, dan mata pelajaran</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
          <Plus size={16} /> Buat Tryout
        </button>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-4)', overflowY: 'auto' }}>
          <div className="card" style={{ padding: 'var(--space-6)', maxWidth: 560, width: '100%', margin: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-5)' }}>
              <h3 style={{ fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <ClipboardList size={18} style={{ color: 'var(--primary)' }} />
                {editTarget ? 'Edit Tryout' : 'Buat Tryout Baru'}
              </h3>
              <button onClick={resetForm} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--neutral-400)' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div className="form-group">
                <label className="form-label">Nama Tryout *</label>
                <input className="form-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="e.g. Tryout Matematika SD Kelas 5" />
              </div>
              <div className="form-group">
                <label className="form-label">Program *</label>
                <select className="form-input" value={form.program_id} onChange={e => setForm({ ...form, program_id: e.target.value })}>
                  <option value="">Pilih Program</option>
                  {programs.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-3)' }}>
                <div className="form-group">
                  <label className="form-label">Jenjang *</label>
                  <select className="form-input" value={form.jenjang} onChange={e => setForm({ ...form, jenjang: e.target.value, kelas: '', mata_pelajaran: '' })}>
                    <option value="">Pilih</option>
                    <option value="SD">SD</option><option value="SMP">SMP</option><option value="SMA">SMA</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Kelas *</label>
                  <select className="form-input" value={form.kelas} onChange={e => setForm({ ...form, kelas: e.target.value })} disabled={!form.jenjang}>
                    <option value="">Pilih</option>
                    {kelasOptions.map(k => <option key={k} value={k}>Kelas {k}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Mata Pelajaran</label>
                  <select className="form-input" value={form.mata_pelajaran} onChange={e => setForm({ ...form, mata_pelajaran: e.target.value })} disabled={!form.jenjang}>
                    <option value="">Semua</option>
                    {mapelOptions.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                <div className="form-group">
                  <label className="form-label">Jumlah Soal</label>
                  <input className="form-input" type="number" min={5} max={50} value={form.jumlahSoal} onChange={e => setForm({ ...form, jumlahSoal: e.target.value })} disabled={!!editTarget} />
                  {!!editTarget && <div style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-400)', marginTop: 4 }}>Jumlah soal tidak bisa diedit setelah dibuat</div>}
                </div>
                <div className="form-group">
                  <label className="form-label">Durasi (menit)</label>
                  <input className="form-input" type="number" min={5} max={180} value={form.duration_minutes} onChange={e => setForm({ ...form, duration_minutes: e.target.value })} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                <div className="form-group">
                  <label className="form-label">Tanggal Buka *</label>
                  <input className="form-input" type="datetime-local" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Tanggal Tutup *</label>
                  <input className="form-input" type="datetime-local" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} />
                </div>
              </div>
              {!editTarget && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', cursor: 'pointer', fontSize: 'var(--text-sm)', fontWeight: 600 }}>
                  <input type="checkbox" checked={form.autoSelect} onChange={e => setForm({ ...form, autoSelect: e.target.checked })} />
                  Generate soal acak
                </label>
              )}
              <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', cursor: 'pointer', fontSize: 'var(--text-sm)', fontWeight: 600 }}>
                <input type="checkbox" checked={form.is_active} onChange={e => setForm({ ...form, is_active: e.target.checked })} />
                Aktifkan tryout
              </label>
            </div>
            <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-5)' }}>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSave}
                disabled={!form.title || !form.jenjang || !form.kelas || !form.start_time || !form.end_time || !form.program_id}>
                {editTarget ? 'Simpan Perubahan' : 'Buat Tryout'}
              </button>
              <button className="btn btn-secondary" onClick={resetForm}>Batal</button>
            </div>
          </div>
        </div>
      )}

      {/* Tryout List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 'var(--space-10)' }}>Memuat data tryout...</div>
        ) : tryouts.map(t => (
          <div key={t.id} className="card" style={{ padding: 'var(--space-4)', border: `1px solid ${isNowOpen(t) ? 'rgba(34,197,94,0.3)' : 'var(--cream-200)'}` }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
              <div>
                <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-2)', flexWrap: 'wrap' }}>
                  <span style={{ background: 'var(--primary)', color: 'white', padding: '2px 10px', borderRadius: '999px', fontSize: 'var(--text-xs)', fontWeight: 700 }}>{t.jenjang} · Kelas {t.kelas}</span>
                  {t.mata_pelajaran && <span style={{ background: 'var(--cream-100)', color: 'var(--neutral-600)', padding: '2px 10px', borderRadius: '999px', fontSize: 'var(--text-xs)', fontWeight: 600 }}>{t.mata_pelajaran}</span>}
                  <span style={{ padding: '2px 10px', borderRadius: '999px', fontSize: 'var(--text-xs)', fontWeight: 700, background: isNowOpen(t) ? 'rgba(34,197,94,0.1)' : t.is_active ? 'rgba(234,179,8,0.1)' : 'var(--cream-50)', color: isNowOpen(t) ? '#16a34a' : t.is_active ? '#ca8a04' : 'var(--neutral-400)' }}>
                    {isNowOpen(t) ? '● Sedang Buka' : t.is_active ? 'Terjadwal' : 'Nonaktif'}
                  </span>
                </div>
                <h3 style={{ fontFamily: 'var(--font-sans)', marginBottom: 'var(--space-2)' }}>{t.title}</h3>
                <div style={{ display: 'flex', gap: 'var(--space-4)', fontSize: 'var(--text-sm)', color: 'var(--neutral-500)', flexWrap: 'wrap' }}>
                  <span><BookOpen size={13} style={{ display: 'inline', verticalAlign: 'middle' }} /> {t.jumlahSoal} soal</span>
                  <span><Clock size={13} style={{ display: 'inline', verticalAlign: 'middle' }} /> {t.duration_minutes} menit</span>
                  <span><Calendar size={13} style={{ display: 'inline', verticalAlign: 'middle' }} /> {formatDate(t.start_time)} – {formatDate(t.end_time)}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                <button className="btn btn-ghost btn-sm" onClick={() => startEdit(t)}><Pencil size={14} /> Edit</button>
                <button className="btn btn-ghost btn-sm" style={{ color: 'var(--error)' }} onClick={() => setDeleteTarget(t)}><Trash2 size={14} /></button>
              </div>
            </div>
          </div>
        ))}
        {!loading && tryouts.length === 0 && (
          <div style={{ textAlign: 'center', padding: 'var(--space-10)', color: 'var(--neutral-400)' }}>
            <ClipboardList size={48} style={{ opacity: 0.4, marginBottom: 'var(--space-3)' }} />
            <p>Belum ada tryout. Buat tryout pertama sekarang!</p>
          </div>
        )}
      </div>

      {/* Delete Modal */}
      {deleteTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-4)' }}>
          <div className="card" style={{ padding: 'var(--space-6)', maxWidth: 400, width: '100%', textAlign: 'center' }}>
            <Trash2 size={40} style={{ color: 'var(--error)', marginBottom: 'var(--space-3)' }} />
            <h3 style={{ marginBottom: 'var(--space-2)' }}>Hapus Tryout?</h3>
            <p style={{ color: 'var(--neutral-500)', marginBottom: 'var(--space-5)', fontSize: 'var(--text-sm)' }}>
              "{deleteTarget.title}" akan dihapus permanen.
            </p>
            <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setDeleteTarget(null)}>Batal</button>
              <button className="btn btn-primary" style={{ flex: 1, background: 'var(--error)', borderColor: 'var(--error)' }}
                onClick={async () => {
                  const supabase = createClient();
                  await supabase.from('tryouts').delete().eq('id', deleteTarget.id);
                  fetchTryouts();
                  setDeleteTarget(null);
                }}>Hapus</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
