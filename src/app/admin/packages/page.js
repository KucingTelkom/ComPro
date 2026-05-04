'use client';

import { useState, useEffect } from 'react';
import { Package, Plus, X, Pencil, Trash2, Star, Sparkles, Check, FileText, CheckCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/browser-client';

export default function AdminPackagesPage() {
  const [activeTab, setActiveTab] = useState('programs'); // 'programs' or 'renewals'
  const [programs, setPrograms] = useState([]);
  const [renewals, setRenewals] = useState([]);
  const [loading, setLoading] = useState(true);

  // Program form state
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  
  // Single form for Program
  const [form, setForm] = useState({
    title: '', jenjang: 'SD', price: '', total_sessions: 20, description: '', duration: '',
    features: ['', '', '', ''],
    single_pack_price: '', single_pack_duration: '', single_pack_features: ['', '', '']
  });

  const fetchAll = async () => {
    setLoading(true);
    const supabase = createClient();
    
    const { data: progData } = await supabase.from('programs').select('*').order('id');
    if (progData) setPrograms(progData);

    const { data: renData } = await supabase.from('renewals').select('*, students(*, users(*)), programs(title, price, single_pack_price)').order('created_at', { ascending: false });
    if (renData) setRenewals(renData);
    
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const resetForm = () => {
    setForm({
      title: '', jenjang: 'SD', price: '', total_sessions: 20, description: '', duration: '',
      features: ['', '', '', ''],
      single_pack_price: '', single_pack_duration: '', single_pack_features: ['', '', '']
    });
    setEditTarget(null);
    setShowForm(false);
  };

  const startEdit = (prog) => {
    setEditTarget(prog);
    const fiturPadded = [...(prog.features || [])];
    while (fiturPadded.length < 5) fiturPadded.push('');
    const spFiturPadded = [...(prog.single_pack_features || [])];
    while (spFiturPadded.length < 3) spFiturPadded.push('');
    
    setForm({
      title: prog.title, jenjang: prog.jenjang, price: prog.price, total_sessions: prog.total_sessions,
      description: prog.description || '', duration: prog.duration || '',
      features: fiturPadded,
      single_pack_price: prog.single_pack_price || '', single_pack_duration: prog.single_pack_duration || '',
      single_pack_features: spFiturPadded
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.title || !form.price) return;
    const supabase = createClient();
    
    const cleanFitur = form.features.filter(f => f.trim());
    const cleanSpFitur = form.single_pack_features.filter(f => f.trim());
    
    const payload = {
      title: form.title, jenjang: form.jenjang, price: Number(form.price), total_sessions: Number(form.total_sessions),
      description: form.description, duration: form.duration, features: cleanFitur,
      single_pack_price: Number(form.single_pack_price), single_pack_duration: form.single_pack_duration,
      single_pack_features: cleanSpFitur
    };

    if (editTarget) {
      await supabase.from('programs').update(payload).eq('id', editTarget.id);
    } else {
      await supabase.from('programs').insert(payload);
    }
    
    fetchAll();
    resetForm();
  };

  const handleApproveRenewal = async (renewal) => {
    const supabase = createClient();
    // Approve
    await supabase.from('renewals').update({ status: 'approved' }).eq('id', renewal.id);
    // Add sessions to student
    const student = renewal.students;
    if (student) {
      await supabase.from('students').update({
        remaining_sessions: (student.remaining_sessions || 0) + (renewal.requested_sessions || 0)
      }).eq('id', student.id);
    }
    alert('Perpanjangan berhasil disetujui. Sesi siswa telah ditambah.');
    fetchAll();
  };

  const handleRejectRenewal = async (renewal) => {
    const supabase = createClient();
    await supabase.from('renewals').update({ status: 'rejected' }).eq('id', renewal.id);
    alert('Perpanjangan ditolak.');
    fetchAll();
  };

  const formatCurrency = (val) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val);

  return (
    <div className="animate-fadeIn">
      <div className="dashboard-header">
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <Package size={24} style={{ color: 'var(--primary)' }} /> Paket Program
          </h1>
          <p>Kelola paket bimbingan yang tersedia untuk setiap program jenjang</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
          <Plus size={16} /> Tambah Paket
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-6)', borderBottom: '1px solid var(--cream-200)' }}>
        <button 
          onClick={() => setActiveTab('programs')}
          style={{ 
            padding: 'var(--space-3) var(--space-4)', 
            background: 'none', border: 'none', cursor: 'pointer',
            borderBottom: activeTab === 'programs' ? '2px solid var(--primary)' : '2px solid transparent',
            color: activeTab === 'programs' ? 'var(--primary-dark)' : 'var(--neutral-500)',
            fontWeight: activeTab === 'programs' ? 700 : 500,
            transition: 'all 0.2s'
          }}
        >
          Program Utama
        </button>
        <button 
          onClick={() => setActiveTab('renewals')}
          style={{ 
            padding: 'var(--space-3) var(--space-4)', 
            background: 'none', border: 'none', cursor: 'pointer',
            borderBottom: activeTab === 'renewals' ? '2px solid var(--primary)' : '2px solid transparent',
            color: activeTab === 'renewals' ? 'var(--primary-dark)' : 'var(--neutral-500)',
            fontWeight: activeTab === 'renewals' ? 700 : 500,
            display: 'flex', alignItems: 'center', gap: 'var(--space-2)'
          }}
        >
          Approval Perpanjangan
          {renewals.filter(r => r.status === 'pending').length > 0 && (
            <span style={{ background: 'var(--error)', color: 'white', padding: '2px 6px', borderRadius: '99px', fontSize: '10px' }}>
              {renewals.filter(r => r.status === 'pending').length}
            </span>
          )}
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 'var(--space-10)' }}>Memuat data...</div>
      ) : activeTab === 'programs' ? (
        <>
          {/* Programs List */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 'var(--space-4)' }}>
            {programs.map(prog => (
              <div key={prog.id} className="card" style={{ padding: 'var(--space-5)', border: '1px solid var(--cream-200)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 'var(--space-3)' }}>
                  <div>
                    <span style={{ background: 'var(--primary)', color: 'white', padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 700 }}>{prog.jenjang}</span>
                    <h3 style={{ fontFamily: 'var(--font-sans)', marginTop: 4 }}>{prog.title}</h3>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(prog)}><Pencil size={14} /></button>
                  </div>
                </div>
                
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-500)', marginBottom: 'var(--space-4)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {prog.description}
                </p>

                <div style={{ background: 'var(--cream-50)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)' }}>
                  <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--neutral-500)', marginBottom: 4 }}>Paket Bundle:</div>
                  <div style={{ fontWeight: 700, fontSize: 'var(--text-lg)', color: 'var(--primary-dark)', marginBottom: 4 }}>{formatCurrency(prog.price)}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-600)' }}>{prog.total_sessions} Sesi · {prog.duration}</div>
                </div>

                {prog.single_pack_price > 0 && (
                  <div style={{ background: 'rgba(59, 130, 246, 0.05)', border: '1px dashed rgba(59, 130, 246, 0.2)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)' }}>
                    <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: '#3b82f6', marginBottom: 4 }}>Harga Satuan (Per Sesi):</div>
                    <div style={{ fontWeight: 700, fontSize: 'var(--text-md)', color: '#1d4ed8', marginBottom: 4 }}>{formatCurrency(prog.single_pack_price)}</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-600)' }}>{prog.single_pack_duration}</div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Form Modal */}
          {showForm && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'var(--space-4)', overflowY: 'auto' }}>
              <div className="card" style={{ padding: 'var(--space-6)', maxWidth: 600, width: '100%', margin: 'auto', maxHeight: '90vh', overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-5)' }}>
                  <h3 style={{ fontFamily: 'var(--font-sans)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <Package size={18} style={{ color: 'var(--primary)' }} />
                    {editTarget ? 'Edit Program' : 'Tambah Program Baru'}
                  </h3>
                  <button onClick={resetForm} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--neutral-400)' }}><X size={20} /></button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                    <div className="form-group">
                      <label className="form-label">Nama Program *</label>
                      <input className="form-input" value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="e.g. Bimbingan Belajar SMA" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Jenjang *</label>
                      <select className="form-input" value={form.jenjang} onChange={e => setForm({...form, jenjang: e.target.value})}>
                        <option value="SD">SD</option><option value="SMP">SMP</option><option value="SMA">SMA</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Deskripsi</label>
                    <textarea className="form-input" value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={2} />
                  </div>
                  
                  <h4 style={{ fontSize: 'var(--text-sm)', borderBottom: '1px solid var(--cream-200)', paddingBottom: 4, marginTop: 8 }}>Harga Bundle Utama</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-3)' }}>
                    <div className="form-group">
                      <label className="form-label">Harga (Rp) *</label>
                      <input className="form-input" type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Total Sesi *</label>
                      <input className="form-input" type="number" value={form.total_sessions} onChange={e => setForm({...form, total_sessions: e.target.value})} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Durasi/Label</label>
                      <input className="form-input" value={form.duration} onChange={e => setForm({...form, duration: e.target.value})} placeholder="e.g. Paket 30 Sesi" />
                    </div>
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Fitur Utama (Bundle)</label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                      {form.features.map((f, i) => (
                        <input key={i} className="form-input" value={f} onChange={e => {
                          const arr = [...form.features]; arr[i] = e.target.value; setForm({...form, features: arr});
                        }} placeholder={`Fitur ${i + 1}`} />
                      ))}
                    </div>
                  </div>

                  <h4 style={{ fontSize: 'var(--text-sm)', borderBottom: '1px solid var(--cream-200)', paddingBottom: 4, marginTop: 8 }}>Harga Satuan (Single Pack)</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
                    <div className="form-group">
                      <label className="form-label">Harga Per Sesi (Rp)</label>
                      <input className="form-input" type="number" value={form.single_pack_price} onChange={e => setForm({...form, single_pack_price: e.target.value})} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Durasi / Sesi</label>
                      <input className="form-input" value={form.single_pack_duration} onChange={e => setForm({...form, single_pack_duration: e.target.value})} placeholder="e.g. 1 Jam 30 Menit" />
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-5)' }}>
                  <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSave} disabled={!form.title || !form.price}>
                    {editTarget ? 'Simpan Perubahan' : 'Tambah Program'}
                  </button>
                  <button className="btn btn-secondary" onClick={resetForm}>Batal</button>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {renewals.map(r => (
            <div key={r.id} className="card" style={{ padding: 'var(--space-5)', border: `1px solid ${r.status === 'pending' ? 'var(--warning)' : 'var(--cream-200)'}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
                <div>
                  <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
                    <span style={{ 
                      padding: '2px 10px', borderRadius: '99px', fontSize: '10px', fontWeight: 700,
                      background: r.status === 'pending' ? 'var(--warning-light)' : r.status === 'approved' ? 'var(--success-light)' : 'rgba(239, 68, 68, 0.1)',
                      color: r.status === 'pending' ? 'var(--warning)' : r.status === 'approved' ? 'var(--success)' : 'var(--error)'
                    }}>
                      {r.status.toUpperCase()}
                    </span>
                    <span style={{ fontSize: '10px', color: 'var(--neutral-400)', alignSelf: 'center' }}>
                      {new Date(r.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <h3 style={{ fontSize: 'var(--text-md)', marginBottom: 4 }}>{r.students?.users?.name || 'Siswa Unknown'} <span style={{ color: 'var(--neutral-400)', fontWeight: 400 }}>({r.students?.users?.email})</span></h3>
                  <p style={{ color: 'var(--neutral-600)', fontSize: 'var(--text-sm)', marginBottom: 2 }}>Membeli: <strong>{r.package_name || r.programs?.title}</strong></p>
                  <p style={{ color: 'var(--neutral-600)', fontSize: 'var(--text-sm)', marginBottom: 0 }}>
                    Total Bayar: <strong>{formatCurrency(r.amount || (r.requested_sessions * (r.programs?.single_pack_price || 0)) || r.programs?.price || 0)}</strong> (+ {r.requested_sessions || 0} Sesi)
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  {r.payment_proof_url && (
                    <a href={r.payment_proof_url} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" style={{ marginBottom: 'var(--space-2)', display: 'inline-flex' }}>
                      <FileText size={14} /> Lihat Bukti Transfer
                    </a>
                  )}
                  {r.status === 'pending' && (
                    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                      <button className="btn btn-sm" style={{ background: 'var(--error)', color: 'white', border: 'none' }} onClick={() => handleRejectRenewal(r)}>
                        <X size={14} /> Tolak
                      </button>
                      <button className="btn btn-primary btn-sm" onClick={() => handleApproveRenewal(r)}>
                        <Check size={14} /> Approve & Tambah Sesi
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          {renewals.length === 0 && (
            <div style={{ textAlign: 'center', padding: 'var(--space-8)', color: 'var(--neutral-400)' }}>Belum ada data perpanjangan.</div>
          )}
        </div>
      )}
    </div>
  )
}
