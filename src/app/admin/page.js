'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Users, FileText, BookOpen, UserCheck, Clock, ArrowRight, TrendingUp } from 'lucide-react';
import { createClient } from '@/lib/supabase/browser-client';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    pending: 0,
    approved: 0,
    students: 0,
    materials: 0
  });
  const [recentRegistrations, setRecentRegistrations] = useState([]);
  const [recentStudents, setRecentStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const supabase = createClient();
      
      // Fetch registrations count
      const { count: pendingCount } = await supabase.from('registrations').select('*', { count: 'exact', head: true }).eq('status', 'pending');
      const { count: approvedCount } = await supabase.from('registrations').select('*', { count: 'exact', head: true }).eq('status', 'approved');
      
      // Fetch students count
      const { count: studentsCount } = await supabase.from('students').select('*', { count: 'exact', head: true });
      
      // Fetch materials count
      const { count: materialsCount } = await supabase.from('materials').select('*', { count: 'exact', head: true });
      
      setStats({
        pending: pendingCount || 0,
        approved: approvedCount || 0,
        students: studentsCount || 0,
        materials: materialsCount || 0
      });
      
      // Fetch recent registrations
      const { data: recentRegs } = await supabase
        .from('registrations')
        .select('*, programs(title)')
        .order('created_at', { ascending: false })
        .limit(4);
      setRecentRegistrations(recentRegs || []);
      
      // Fetch recent students
      const { data: recentStus } = await supabase
        .from('students')
        .select('*, users(name), programs(title)')
        .order('joined_at', { ascending: false })
        .limit(4);
      setRecentStudents(recentStus || []);
      
      setLoading(false);
    };
    
    fetchData();
  }, []);

  if (loading) {
    return <div style={{ padding: 'var(--space-10)', textAlign: 'center' }}>Memuat Dashboard...</div>;
  }

  return (
    <div className="animate-fadeIn">
      <div className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p>Selamat datang kembali! Berikut ringkasan data terkini.</p>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-icon warning">
            <Clock size={24} />
          </div>
          <div>
            <div className="stat-card-value">{stats.pending}</div>
            <div className="stat-card-label">Pendaftaran Pending</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon success">
            <UserCheck size={24} />
          </div>
          <div>
            <div className="stat-card-value">{stats.approved}</div>
            <div className="stat-card-label">Disetujui</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon primary">
            <Users size={24} />
          </div>
          <div>
            <div className="stat-card-value">{stats.students}</div>
            <div className="stat-card-label">Siswa Aktif</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-card-icon info">
            <BookOpen size={24} />
          </div>
          <div>
            <div className="stat-card-value">{stats.materials}</div>
            <div className="stat-card-label">Total Materi</div>
          </div>
        </div>
      </div>

      {/* Recent Registrations */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)' }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
            <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 'var(--text-md)' }}>Pendaftaran Terbaru</h3>
            <Link href="/admin/registrations" style={{ fontSize: 'var(--text-sm)', display: 'flex', alignItems: 'center', gap: 4 }}>
              Lihat Semua <ArrowRight size={14} />
            </Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {recentRegistrations.map((reg) => (
              <div key={reg.id} style={{ 
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: 'var(--space-3)', borderRadius: 'var(--radius-md)',
                background: 'var(--cream-50)'
              }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-base)', color: 'var(--neutral-800)' }}>
                    {reg.full_name}
                  </div>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-500)' }}>
                    {reg.programs?.title || '-'}
                  </div>
                </div>
                <span className={`badge badge-${reg.status}`}>
                  {reg.status === 'pending' ? 'Pending' : reg.status === 'approved' ? 'Disetujui' : 'Ditolak'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
            <h3 style={{ fontFamily: 'var(--font-sans)', fontSize: 'var(--text-md)' }}>Siswa Aktif</h3>
            <Link href="/admin/students" style={{ fontSize: 'var(--text-sm)', display: 'flex', alignItems: 'center', gap: 4 }}>
              Lihat Semua <ArrowRight size={14} />
            </Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {recentStudents.map((student) => (
              <div key={student.id} style={{ 
                display: 'flex', alignItems: 'center', gap: 'var(--space-3)',
                padding: 'var(--space-3)', borderRadius: 'var(--radius-md)',
                background: 'var(--cream-50)'
              }}>
                <div style={{
                  width: 36, height: 36, borderRadius: '50%',
                  background: 'rgba(139,115,85,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: 'var(--primary)', fontWeight: 600, fontSize: 'var(--text-sm)', flexShrink: 0
                }}>
                  {student.users?.name?.charAt(0) || '?'}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 'var(--text-base)', color: 'var(--neutral-800)' }}>
                    {student.users?.name || 'Unknown User'}
                  </div>
                  <div style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-500)' }}>
                    {student.programs?.title || '-'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
