'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Plus, Edit2, Trash2, Video, X, Calendar, Clock, Users, Search } from 'lucide-react';
import { createClient } from '@/lib/supabase/browser-client';
import { formatDateTime } from '@/lib/data';

export default function SchedulesPage() {
  const [schedules, setSchedules] = useState([]);
  const [students, setStudents] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  
  const [search, setSearch] = useState('');
  const [filterProgram, setFilterProgram] = useState('');
  
  const [formData, setFormData] = useState({
    subject: 'Mentoring Zoom',
    startTime: '',
    endTime: '',
    meetingLink: '',
    selectedStudents: [],
  });

  useEffect(() => {
    const fetchData = async () => {
      const supabase = createClient();
      
      // Fetch students for selection
      const { data: stData } = await supabase
        .from('students')
        .select('*, users(name, email), programs(title)');
      if (stData) setStudents(stData);

      // Fetch programs
      const { data: progData } = await supabase.from('programs').select('*');
      if (progData) setPrograms(progData);
        
      // Fetch schedules with access
      const { data: schData } = await supabase
        .from('schedules')
        .select('*, schedule_access(student_id)')
        .order('start_time', { ascending: true });
        
      if (schData) {
        setSchedules(schData.map(s => ({
          ...s,
          assignedStudentIds: s.schedule_access.map(a => a.student_id)
        })));
      }
      
      setLoading(false);
    };
    fetchData();
  }, []);

  if (loading) return <div style={{ padding: 'var(--space-8)' }}>Memuat data jadwal...</div>;

  const openAddModal = () => {
    setEditingId(null);
    setFormData({
      subject: 'Mentoring Zoom',
      startTime: '',
      endTime: '',
      meetingLink: '',
      selectedStudents: [],
    });
    setShowModal(true);
  };

  const openEditModal = (sch) => {
    setEditingId(sch.id);
    const toLocalString = (iso) => {
      if (!iso) return '';
      const date = new Date(iso);
      date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
      return date.toISOString().slice(0, 16);
    };
    setFormData({
      subject: sch.subject,
      startTime: toLocalString(sch.start_time),
      endTime: toLocalString(sch.end_time),
      meetingLink: sch.meeting_link || '',
      selectedStudents: sch.assignedStudentIds || [],
    });
    setShowModal(true);
  };

  const handleDelete = async (schId) => {
    if (window.confirm('Yakin ingin menghapus jadwal ini?')) {
      const supabase = createClient();
      await supabase.from('schedules').delete().eq('id', schId);
      setSchedules(schedules.filter(s => s.id !== schId));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (formData.selectedStudents.length === 0) {
      alert("Pilih minimal satu siswa untuk sesi ini!");
      return;
    }
    
    setSaving(true);
    const supabase = createClient();
    
    const startIso = new Date(formData.startTime).toISOString();
    const endIso = new Date(formData.endTime).toISOString();

    if (editingId) {
      // Update schedule
      const { data, error } = await supabase.from('schedules').update({
        subject: formData.subject,
        start_time: startIso,
        end_time: endIso,
        meeting_link: formData.meetingLink,
      }).eq('id', editingId).select().single();
      
      if (data) {
        // Re-create access
        await supabase.from('schedule_access').delete().eq('schedule_id', editingId);
        const accesses = formData.selectedStudents.map(stId => ({ schedule_id: editingId, student_id: stId }));
        await supabase.from('schedule_access').insert(accesses);
        
        setSchedules(schedules.map(s => s.id === editingId ? { ...data, assignedStudentIds: formData.selectedStudents } : s));
      }
    } else {
      // Create schedule
      const { data: newSch } = await supabase.from('schedules').insert({
        subject: formData.subject,
        start_time: startIso,
        end_time: endIso,
        meeting_link: formData.meetingLink,
      }).select().single();
      
      if (newSch) {
        const accesses = formData.selectedStudents.map(stId => ({ schedule_id: newSch.id, student_id: stId }));
        await supabase.from('schedule_access').insert(accesses);
        
        setSchedules([...schedules, { ...newSch, assignedStudentIds: formData.selectedStudents }].sort((a, b) => new Date(a.start_time) - new Date(b.start_time)));
      }
    }
    setSaving(false);
    setShowModal(false);
  };

  const toggleStudentSelection = (stId) => {
    setFormData(prev => {
      const isSelected = prev.selectedStudents.includes(stId);
      return {
        ...prev,
        selectedStudents: isSelected 
          ? prev.selectedStudents.filter(id => id !== stId)
          : [...prev.selectedStudents, stId]
      };
    });
  };

  const displayedStudents = filterProgram 
    ? students.filter(s => s.program_id && s.program_id.toString() === filterProgram.toString()) 
    : students;

  const selectAllStudents = () => {
    setFormData(prev => {
      const displayedIds = displayedStudents.map(s => s.id);
      const newSelected = [...new Set([...prev.selectedStudents, ...displayedIds])];
      return { ...prev, selectedStudents: newSelected };
    });
  };

  const deselectAllStudents = () => {
    setFormData(prev => {
      const displayedIds = displayedStudents.map(s => s.id);
      return { ...prev, selectedStudents: prev.selectedStudents.filter(id => !displayedIds.includes(id)) };
    });
  };

  const filteredSchedules = schedules.filter(sch => sch.subject.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <div className="animate-fadeIn">
        <div className="dashboard-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1>Jadwal Mentoring Zoom</h1>
          <p>Kelola jadwal tatap muka secara global untuk banyak siswa sekaligus.</p>
        </div>
        <button className="btn btn-primary" onClick={openAddModal}>
          <Plus size={16} /> Buat Sesi Mentoring
        </button>
      </div>

      <div className="card" style={{ padding: 'var(--space-6)', marginBottom: 'var(--space-6)' }}>
        <div style={{ display: 'flex', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
          <div className="search-bar" style={{ flex: 1, maxWidth: 400 }}>
            <Search size={18} />
            <input 
              type="text" 
              placeholder="Cari topik mentoring..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', background: 'transparent', border: 'none', outline: 'none' }}
            />
          </div>
        </div>

        {filteredSchedules.length === 0 ? (
          <div className="empty-state" style={{ background: 'var(--cream-50)', padding: 'var(--space-12)' }}>
             <Calendar size={48} style={{ color: 'var(--neutral-300)', marginBottom: 'var(--space-4)' }} />
             <h3>Belum Ada Jadwal</h3>
             <p>Belum ada jadwal mentoring yang dibuat.</p>
             <button className="btn btn-primary" onClick={openAddModal} style={{ marginTop: 'var(--space-4)', justifyContent: 'center', alignItems: 'center'}}>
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
                  <th>Siswa Terdaftar</th>
                  <th>Zoom Link</th>
                  <th style={{ textAlign: 'right' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredSchedules.map(sch => (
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Users size={14} style={{ color: 'var(--primary)' }} />
                        <span style={{ fontWeight: 600 }}>{sch.assignedStudentIds.length} Siswa</span>
                      </div>
                    </td>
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
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content animate-slideUp" style={{ maxWidth: 600 }}>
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

              <div className="form-group">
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
              
              <div className="form-group" style={{ marginTop: 'var(--space-2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
                  <label className="form-label" style={{ margin: 0 }}>Pilih Siswa Peserta</label>
                  <select 
                    className="form-select" 
                    style={{ width: 'auto', height: 32, fontSize: 'var(--text-xs)', padding: '0 30px 0 10px' }}
                    value={filterProgram}
                    onChange={e => setFilterProgram(e.target.value)}
                  >
                    <option value="">Semua Program</option>
                    {programs.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                  </select>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
                    <button type="button" onClick={selectAllStudents} style={{ fontSize: 'var(--text-xs)', color: 'var(--primary)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>Pilih Semua (Filter)</button>
                    <button type="button" onClick={deselectAllStudents} style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-500)', background: 'none', border: 'none', cursor: 'pointer' }}>Batal Pilih (Filter)</button>
                </div>
                <div style={{ 
                  maxHeight: 200, overflowY: 'auto', 
                  border: '1px solid var(--cream-200)', borderRadius: 'var(--radius-md)',
                  padding: 'var(--space-2)'
                }}>
                  {displayedStudents.map(st => (
                    <label key={st.id} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', padding: 'var(--space-2)', cursor: 'pointer', borderBottom: '1px solid var(--cream-100)' }}>
                      <input 
                        type="checkbox" 
                        checked={formData.selectedStudents.includes(st.id)}
                        onChange={() => toggleStudentSelection(st.id)}
                        style={{ width: 16, height: 16, accentColor: 'var(--primary)' }}
                      />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)' }}>{st.users?.name}</div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-500)' }}>{st.programs?.title} - Kelas {st.kelas}</div>
                      </div>
                    </label>
                  ))}
                </div>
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
    </>
  );
}
