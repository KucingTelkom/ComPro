'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Plus, Edit2, Trash2, Video, X, Calendar, Phone } from 'lucide-react';
import { createClient } from '@/lib/supabase/browser-client';
import { formatDateTime } from '@/lib/data';

export default function StudentScheduleManager({ params }) {
  const { id } = use(params);
  
  const [student, setStudent] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    subject: 'Mentoring Zoom',
    startTime: '',
    endTime: '',
    meetingLink: '',
  });

  useEffect(() => {
    const fetchData = async () => {
      const supabase = createClient();
      
      const { data: stData } = await supabase
        .from('students')
        .select('*, users(name, email)')
        .eq('id', id)
        .single();
        
      if (stData) {
        setStudent({ ...stData, name: stData.users?.name });
        
        // Fetch schedules via schedule_access
        const { data: accessData } = await supabase
          .from('schedule_access')
          .select('schedule_id')
          .eq('student_id', id);
          
        if (accessData && accessData.length > 0) {
          const scheduleIds = accessData.map(a => a.schedule_id);
          const { data: schData } = await supabase
            .from('schedules')
            .select('*')
            .in('id', scheduleIds)
            .order('start_time', { ascending: true });
            
          if (schData) setSchedules(schData);
        }
      }
      setLoading(false);
    };
    fetchData();
  }, [id]);

  if (loading) return <div style={{ padding: 'var(--space-8)' }}>Memuat data jadwal...</div>;

  if (!student) {
    return (
      <div className="empty-state">
        <h3>Siswa tidak ditemukan</h3>
        <p>Data siswa dengan ID {id} tidak ada.</p>
        <Link href="/admin/students" className="btn btn-primary" style={{ marginTop: 'var(--space-4)' }}>Kembali</Link>
      </div>
    );
  }

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      subject: 'Mentoring Zoom',
      startTime: '',
      endTime: '',
      meetingLink: '',
    });
    setShowModal(true);
  };

  const openEditModal = (sch) => {
    setEditingId(sch.id);
    // Format for datetime-local: YYYY-MM-DDTHH:mm
    const toLocalString = (iso) => iso ? new Date(iso).toISOString().slice(0, 16) : '';
    setFormData({
      subject: sch.subject,
      startTime: toLocalString(sch.start_time),
      endTime: toLocalString(sch.end_time),
      meetingLink: sch.meeting_link || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (schId) => {
    if (window.confirm('Yakin ingin menghapus jadwal ini?')) {
      const supabase = createClient();
      await supabase.from('schedule_access').delete().eq('schedule_id', schId).eq('student_id', id);
      await supabase.from('schedules').delete().eq('id', schId);
      setSchedules(schedules.filter(s => s.id !== schId));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const supabase = createClient();
    
    const startIso = new Date(formData.startTime).toISOString();
    const endIso = new Date(formData.endTime).toISOString();

    if (editingId) {
      // Update
      const { data, error } = await supabase.from('schedules').update({
        subject: formData.subject,
        start_time: startIso,
        end_time: endIso,
        meeting_link: formData.meetingLink,
      }).eq('id', editingId).select().single();
      
      if (data) {
        setSchedules(schedules.map(s => s.id === editingId ? data : s));
      }
    } else {
      // Create
      const { data: newSch } = await supabase.from('schedules').insert({
        program_id: student.program_id,
        subject: formData.subject,
        start_time: startIso,
        end_time: endIso,
        meeting_link: formData.meetingLink,
      }).select().single();
      
      if (newSch) {
        await supabase.from('schedule_access').insert({
          schedule_id: newSch.id,
          student_id: id,
        });
        setSchedules([...schedules, newSch].sort((a, b) => new Date(a.start_time) - new Date(b.start_time)));
      }
    }
    setSaving(false);
    setShowModal(false);
  };

  return (
    <div className="animate-fadeIn">
      <Link href="/admin/students" className="btn btn-ghost" style={{ marginBottom: 'var(--space-4)', padding: '0 var(--space-2)' }}>
        <ArrowLeft size={16} /> Kembali ke Data Siswa
      </Link>
      
      <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Kelola Mentoring Zoom</h1>
          <p>
            Mengatur jadwal tatap muka eksklusif untuk <strong style={{ color: 'var(--primary-dark)' }}>{student.name}</strong>
          </p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={16} /> Buat Sesi Baru
        </button>
      </div>

      <div className="card" style={{ padding: 'var(--space-6)' }}>
        <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-6)', flexWrap: 'wrap' }}>
          <div className="badge badge-pending">
            <Calendar size={14} /> Total {schedules.length} Sesi Mentoring
          </div>
          {student.phone && (
            <div className="badge" style={{ background: 'rgba(37,211,102,0.12)', color: '#128C7E', gap: 4 }}>
              <Phone size={12} /> {student.phone}
            </div>
          )}
        </div>

        {schedules.length === 0 ? (
          <div className="empty-state" style={{ background: 'var(--cream-50)', padding: 'var(--space-12)' }}>
             <Calendar size={48} style={{ color: 'var(--neutral-300)', marginBottom: 'var(--space-4)' }} />
             <h3>Belum Ada Jadwal</h3>
             <p>Siswa ini belum memiliki sesi mentoring.</p>
             <button className="btn btn-primary" onClick={openAddModal} style={{ marginTop: 'var(--space-4)' }}>
               <Plus size={16} /> Buat Sesi Pertama
             </button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Tanggal & Waktu</th>
                  <th>Topik Mentoring</th>
                  <th>Zoom Link</th>
                  <th style={{ textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {schedules.map(sch => (
                  <tr key={sch.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                        <Clock size={14} /> {formatDateTime(sch.start_time)}
                      </div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-500)', marginTop: 4 }}>
                        Sampai: {formatDateTime(sch.end_time)}
                      </div>
                    </td>
                    <td>{sch.subject}</td>
                    <td>
                      {sch.meeting_link ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span className="badge badge-approved" style={{ gap: 4 }}>
                            <Video size={12} /> Online
                          </span>
                          <a href={sch.meeting_link} target="_blank" rel="noreferrer" style={{ fontSize: 'var(--text-xs)', color: 'var(--primary)', textDecoration: 'underline' }}>
                            Join Zoom
                          </a>
                        </div>
                      ) : (
                        <span className="badge" style={{ background: 'rgba(139,115,85,0.1)', color: 'var(--primary-dark)' }}>
                          Tatap Muka (Offline)
                        </span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'flex-end' }}>
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => openEditModal(sch)} title="Edit Jadwal">
                          <Edit2 size={14} />
                        </button>
                        <button className="btn btn-ghost btn-sm btn-icon" onClick={() => handleDelete(sch.id)} style={{ color: 'var(--error)' }} title="Hapus Jadwal">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content animate-slideUp" style={{ maxWidth: 500 }}>
            <button className="modal-close" onClick={() => setShowModal(false)}>
              <X size={20} />
            </button>
            
            <h2 style={{ marginBottom: 'var(--space-5)' }}>
              {editingId ? 'Edit Jadwal Mentoring' : 'Buat Jadwal Mentoring Baru'}
            </h2>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div className="form-group">
                <label className="form-label">Topik Mentoring</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={formData.subject}
                  onChange={e => setFormData({...formData, subject: e.target.value})}
                  placeholder="Contoh: Pembahasan Tryout UTBK"
                  required
                />
              </div>

              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Waktu Mulai</label>
                  <input 
                    type="datetime-local" 
                    className="form-input" 
                    value={formData.startTime}
                    onChange={e => setFormData({...formData, startTime: e.target.value})}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Waktu Selesai</label>
                  <input 
                    type="datetime-local" 
                    className="form-input" 
                    value={formData.endTime}
                    onChange={e => setFormData({...formData, endTime: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginTop: 'var(--space-2)', paddingTop: 'var(--space-4)', borderTop: '1px solid var(--cream-200)' }}>
                <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Video size={16} /> Link Zoom Meeting
                </label>
                <input 
                  type="url" 
                  className="form-input" 
                  value={formData.meetingLink}
                  onChange={e => setFormData({...formData, meetingLink: e.target.value})}
                  placeholder="https://zoom.us/..."
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Jadwal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
