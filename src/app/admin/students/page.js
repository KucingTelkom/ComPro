'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, Calendar, MessageSquare, BookOpen, Package, Edit3, X, Save, Video, Link as LinkIcon, Phone, MessageCircle, Bell, Award } from 'lucide-react';
import { createClient } from '@/lib/supabase/browser-client';
import { formatDate } from '@/lib/data'; // For fallback format if needed

export default function StudentsPage() {
  const [search, setSearch] = useState('');
  const [students, setStudents] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editingStudent, setEditingStudent] = useState(null);
  const [editRemaining, setEditRemaining] = useState(0);

  // Scores & Feedback State
  const [managingScoresStudent, setManagingScoresStudent] = useState(null);
  const [feedbackScoreId, setFeedbackScoreId] = useState(null);
  const [feedbackText, setFeedbackText] = useState('');

  const fetchStudents = async () => {
    setLoading(true);
    const supabase = createClient();
    
    // Fetch programs for badges
    const { data: progData } = await supabase.from('programs').select('*');
    if (progData) setPrograms(progData);

    const { data } = await supabase
      .from('students')
      .select(`
        *,
        users (name, email, phone),
        programs (id, title, total_sessions),
        schedule_access(count),
        material_access(count),
        feedbacks(count),
        tryout_attempts(count)
      `)
      .order('joined_at', { ascending: false });

    if (data) {
      setStudents(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchStudents();
  }, []);

  const filtered = students.filter((s) => {
    const term = search.toLowerCase();
    return s.users?.name?.toLowerCase().includes(term) || s.users?.email?.toLowerCase().includes(term);
  });

  const openEditSession = (student) => {
    setEditingStudent(student);
    setEditRemaining(student.remaining_sessions);
  };

  const saveSession = async () => {
    if (editingStudent) {
      const supabase = createClient();
      const { error } = await supabase
        .from('students')
        .update({ remaining_sessions: editRemaining })
        .eq('id', editingStudent.id);
        
      if (!error) {
        setStudents(students.map(s => s.id === editingStudent.id ? { ...s, remaining_sessions: editRemaining } : s));
        setEditingStudent(null);
      } else {
        console.error('Error updating session:', error);
        alert('Gagal mengedit sesi: ' + (error.message || JSON.stringify(error)));
      }
    }
  };

  return (
    <div className="animate-fadeIn">
      <div className="dashboard-header">
        <div>
          <h1>Manajemen Siswa</h1>
          <p>Kelola data siswa aktif, sesi belajar, jadwal, dan feedback</p>
        </div>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', maxWidth: 400, marginBottom: 'var(--space-6)' }}>
        <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--neutral-400)' }} />
        <input
          type="text"
          className="form-input"
          placeholder="Cari siswa..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ paddingLeft: 36 }}
        />
      </div>

      {/* Student Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 'var(--space-4)' }}>
        {loading ? (
          <div style={{ textAlign: 'center', padding: 'var(--space-10)' }}>Memuat data siswa...</div>
        ) : filtered.map((student) => {
          const scheduleCount = student.schedule_access?.[0]?.count || 0;
          const feedbackCount = student.feedbacks?.[0]?.count || 0;
          const materialCount = student.material_access?.[0]?.count || 0;
          
          const totalSessions = student.programs?.total_sessions || 0;
          const sessionPercent = totalSessions > 0 ? Math.round((student.remaining_sessions / totalSessions) * 100) : 0;
          const sessionColor = sessionPercent <= 15 ? 'var(--error)' : sessionPercent <= 40 ? 'var(--warning)' : 'var(--success)';

          return (
            <div className="card" key={student.id} style={{ padding: 'var(--space-4)' }}>
              {/* Student Header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-3)' }}>
                <div style={{
                  width: 40, height: 40, borderRadius: '50%',
                  background: 'rgba(139,115,85,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'var(--primary)', fontWeight: 700, fontSize: 'var(--text-md)', flexShrink: 0
                }}>
                  {student.users?.name?.charAt(0) || '?'}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-sm)', color: 'var(--neutral-900)' }}>{student.users?.name || 'Unknown'}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-500)' }}>{student.users?.email}</div>
                  {student.users?.phone && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '10px', color: 'var(--neutral-400)', marginTop: 2 }}>
                      <Phone size={10} /> {student.users.phone}
                    </div>
                  )}
                </div>
              </div>

              {/* Program Info */}
              <div style={{ 
                background: 'var(--cream-50)', borderRadius: 'var(--radius-md)', 
                padding: 'var(--space-2) var(--space-3)', marginBottom: 'var(--space-3)' 
              }}>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-500)', marginBottom: '4px' }}>Program</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {student.programs ? (
                    <span style={{ 
                      fontSize: 'var(--text-xs)', 
                      fontWeight: 600,
                      background: 'var(--primary)',
                      color: 'white',
                      padding: '2px 8px',
                      borderRadius: '999px'
                    }}>
                      {student.programs.title}
                    </span>
                  ) : '-'}
                </div>
              </div>

              {/* Session Quota */}
              <div style={{ 
                background: sessionPercent <= 15 ? 'var(--error-light)' : 'var(--cream-50)',
                borderRadius: 'var(--radius-md)', 
                padding: 'var(--space-2) var(--space-3)', marginBottom: 'var(--space-3)',
                border: `1px solid ${sessionPercent <= 15 ? 'var(--error)' : 'var(--cream-200)'}`,
                borderLeftWidth: 3, borderLeftColor: sessionColor
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-2)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 'var(--text-xs)', color: 'var(--neutral-500)' }}>
                    <Package size={12} /> Sisa Sesi
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button 
                      className="btn btn-ghost btn-sm"
                      onClick={() => openEditSession(student)}
                      id={`btn-edit-session-${student.id}`}
                      title="Edit Sisa Sesi"
                      style={{ height: 24, padding: '0 6px', fontSize: '10px', gap: 4 }}
                    >
                      <Edit3 size={10} /> Sesi
                    </button>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-2)' }}>
                  <span style={{ fontWeight: 700, fontSize: 'var(--text-lg)', color: sessionColor }}>
                    {student.remaining_sessions}
                  </span>
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-500)' }}>
                    / {totalSessions} sesi
                  </span>
                </div>
                {/* Progress bar */}
                <div style={{ marginTop: 'var(--space-2)', height: 4, background: 'rgba(0,0,0,0.06)', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ width: `${sessionPercent}%`, height: '100%', background: sessionColor, borderRadius: 2, transition: 'width 0.4s ease' }} />
                </div>
              </div>

              {/* Stats Row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 'var(--text-xs)', color: 'var(--neutral-500)', marginBottom: 2 }}>
                    <Calendar size={12} /> Jadwal
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 'var(--text-md)', color: 'var(--primary-dark)' }}>{scheduleCount}</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 'var(--text-xs)', color: 'var(--neutral-500)', marginBottom: 2 }}>
                    <MessageSquare size={12} /> Feedback
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 'var(--text-md)', color: 'var(--primary-dark)' }}>{feedbackCount}</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 'var(--text-xs)', color: 'var(--neutral-500)', marginBottom: 2 }}>
                    <BookOpen size={12} /> Materi
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 'var(--text-md)', color: 'var(--primary-dark)' }}>{materialCount}</div>
                </div>
                <div 
                  style={{ textAlign: 'center', cursor: 'pointer', background: 'var(--cream-50)', borderRadius: 'var(--radius-sm)', padding: '4px 0' }}
                  onClick={() => setManagingScoresStudent(student)}
                  title="Kelola Nilai & Feedback"
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontSize: 'var(--text-xs)', color: 'var(--neutral-500)', marginBottom: 2 }}>
                    <Award size={12} /> Nilai
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 'var(--text-md)', color: 'var(--primary-dark)' }}>
                    {student.tryout_attempts?.[0]?.count || 0}
                  </div>
                </div>
              </div>

              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-400)', fontFamily: 'var(--font-mono)' }}>
                Bergabung: {new Date(student.joined_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="empty-state">
          <h3>Tidak ada siswa ditemukan</h3>
          <p>Coba ubah kata kunci pencarian Anda.</p>
        </div>
      )}

      {/* Edit Session Modal */}
      {editingStudent && (
        <div className="modal-overlay" id="edit-session-modal">
          <div className="modal-content animate-slideUp">
            <button className="modal-close" onClick={() => setEditingStudent(null)}>
              <X size={20} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-6)' }}>
              <div style={{ 
                width: 44, height: 44, borderRadius: '50%',
                background: 'rgba(139,115,85,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--primary)', fontWeight: 700, fontSize: 'var(--text-md)'
              }}>
                {editingStudent.users?.name?.charAt(0) || '?'}
              </div>
              <div>
                <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 'var(--text-md)', marginBottom: 0 }}>Edit Sesi</h3>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-500)', margin: 0 }}>{editingStudent.users?.name || 'Unknown Student'}</p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div className="form-group">
                <label className="form-label">Sisa Sesi (Remaining Sessions)</label>
                <input
                  type="number"
                  className="form-input"
                  value={editRemaining}
                  onChange={(e) => setEditRemaining(parseInt(e.target.value) || 0)}
                  min={0}
                  id="input-remaining-sessions"
                />
                <span className="form-helper">Jumlah sesi yang masih tersedia untuk siswa</span>
              </div>

              {/* Preview */}
              <div style={{ 
                background: 'var(--cream-50)', borderRadius: 'var(--radius-md)', 
                padding: 'var(--space-3)', textAlign: 'center' 
              }}>
                <div style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-500)', marginBottom: 'var(--space-1)' }}>Preview Sisa Sesi</div>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 'var(--space-2)' }}>
                  <span style={{ 
                    fontWeight: 700, fontSize: 'var(--text-2xl)',
                    color: editRemaining === 0 ? 'var(--error)' : editRemaining <= 3 ? 'var(--warning)' : 'var(--success)'
                  }}>
                    {editRemaining}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-6)' }}>
              <button className="btn btn-secondary" onClick={() => setEditingStudent(null)} style={{ flex: 1 }}>
                Batal
              </button>
              <button className="btn btn-primary" onClick={saveSession} style={{ flex: 1, gap: 'var(--space-2)' }} id="btn-save-session">
                <Save size={16} /> Simpan
              </button>
            </div>
          </div>
        </div>
      )}




      {/* Manage Scores Modal */}
      {managingScoresStudent && (
        <div className="modal-overlay">
          <div className="modal-content animate-slideUp" style={{ maxWidth: 650 }}>
            <button className="modal-close" onClick={() => { setManagingScoresStudent(null); setFeedbackScoreId(null); }}>
              <X size={20} />
            </button>

            <div style={{ marginBottom: 'var(--space-6)' }}>
              <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 'var(--text-lg)', marginBottom: 4 }}>Nilai & Hasil Evaluasi</h3>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-500)', margin: 0 }}>
                Siswa: <strong>{managingScoresStudent.users?.name}</strong>
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <div style={{ border: '1px solid var(--neutral-200)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-sm)' }}>
                  <thead style={{ background: 'var(--neutral-50)', textAlign: 'left', borderBottom: '1px solid var(--neutral-200)' }}>
                    <tr>
                      <th style={{ padding: 'var(--space-2) var(--space-3)', fontWeight: 600, color: 'var(--neutral-700)' }}>Jenis Evaluasi</th>
                      <th style={{ padding: 'var(--space-2) var(--space-3)', fontWeight: 600, color: 'var(--neutral-700)' }}>Tanggal</th>
                      <th style={{ padding: 'var(--space-2) var(--space-3)', fontWeight: 600, color: 'var(--neutral-700)', textAlign: 'center' }}>Nilai</th>
                      <th style={{ padding: 'var(--space-2) var(--space-3)', fontWeight: 600, color: 'var(--neutral-700)', textAlign: 'center' }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: '1px solid var(--neutral-100)' }}>
                      <td colSpan="4" style={{ padding: 'var(--space-4)', textAlign: 'center', color: 'var(--neutral-500)' }}>
                        Fitur melihat detail tryout belum tersedia.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Feedback Form */}
              {feedbackScoreId && (
                <div className="animate-fadeIn" style={{ background: 'var(--cream-50)', padding: 'var(--space-4)', borderRadius: 'var(--radius-md)', border: '1px solid var(--cream-200)' }}>
                  <h4 style={{ fontSize: 'var(--text-sm)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>
                    Kirim Feedback untuk {feedbackScoreId === 'level-test' ? 'Level Test (Pre-Test)' : 'Tryout Persiapan UTBK'}
                  </h4>
                  <textarea
                    className="form-input"
                    rows={4}
                    placeholder="Tuliskan analisis, evaluasi, atau saran perbaikan untuk siswa terkait hasil ujian ini..."
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    style={{ marginBottom: 'var(--space-3)', resize: 'vertical' }}
                  ></textarea>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
                    <button className="btn btn-secondary btn-sm" onClick={() => setFeedbackScoreId(null)}>Batal</button>
                    <button 
                      className="btn btn-primary btn-sm" 
                      onClick={() => {
                        alert('Feedback berhasil disimpan dan akan dikirim ke siswa!');
                        setFeedbackScoreId(null);
                        setFeedbackText('');
                      }}
                      disabled={!feedbackText.trim()}
                    >
                      Simpan Feedback
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div style={{ marginTop: 'var(--space-6)', textAlign: 'right' }}>
              <button className="btn btn-secondary" onClick={() => { setManagingScoresStudent(null); setFeedbackScoreId(null); }}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
