'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { formatDateTime } from '@/lib/data';
import { Clock, MapPin, Video, ExternalLink } from 'lucide-react';
import { createClient } from '@/lib/supabase/browser-client';

const getDayName = (dateStr) => {
  if (!dateStr) return 'HRI';
  const d = new Date(dateStr);
  const days = ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'];
  return days[d.getDay()];
};

export default function StudentSchedulePage() {
  const { user } = useAuth();
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    
    const fetchSchedule = async () => {
      const supabase = createClient();
      
      const { data: studentData } = await supabase
        .from('students')
        .select('id, program_id')
        .eq('user_id', user.id)
        .single();
        
      if (studentData) {
        let combinedSchedules = [];
        const now = new Date();

        const { data: progSchedules } = await supabase
          .from('schedules')
          .select('*')
          .eq('program_id', studentData.program_id);

        const { data: accessData } = await supabase
          .from('schedule_access')
          .select('schedules(*)')
          .eq('student_id', studentData.id);

        const accessSchedules = accessData ? accessData.map(a => a.schedules).filter(Boolean) : [];
        const allSchedules = [...(progSchedules || []), ...accessSchedules];
        const scheduleData = Array.from(new Map(allSchedules.map(item => [item.id, item])).values());
        
        if (scheduleData.length > 0) {
          combinedSchedules = [...combinedSchedules, ...scheduleData.map(s => ({
            ...s,
            id: `sch-${s.id}`,
            type: 'mentoring'
          }))];
        }

        const { data: tryoutData } = await supabase
          .from('tryouts')
          .select('*')
          .eq('program_id', studentData.program_id);
          
        if (tryoutData) {
          combinedSchedules = [...combinedSchedules, ...tryoutData.map(t => ({
            id: `to-${t.id}`,
            subject: `Tryout: ${t.title}`,
            start_time: t.start_time,
            end_time: t.end_time,
            type: 'tryout'
          }))];
        }

        const { data: matData } = await supabase
          .from('materials')
          .select('*')
          .eq('program_id', studentData.program_id);
          
        if (matData) {
          const exams = matData.filter(m => m.type === 'quiz' && m.start_time);
          combinedSchedules = [...combinedSchedules, ...exams.map(e => ({
            id: `exam-${e.id}`,
            subject: `Ujian: ${e.title}`,
            start_time: e.start_time,
            end_time: e.end_time,
            type: 'exam'
          }))];
        }

        const upcomingSchedules = combinedSchedules.filter(sch => new Date(sch.end_time) > now);
        upcomingSchedules.sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
        
        setSchedule(upcomingSchedules);
      }
      setLoading(false);
    };
    fetchSchedule();
  }, [user]);

  if (loading) {
    return <div style={{ padding: 'var(--space-8)', textAlign: 'center' }}>Memuat jadwal...</div>;
  }

  return (
    <div className="animate-fadeIn">
      <div className="dashboard-header">
        <div>
          <h1>Jadwal Kelas</h1>
          <p>Jadwal kelas personal yang telah diatur oleh admin</p>
        </div>
      </div>

      <div className="schedule-grid">
        {schedule.map((sch) => (
          <div className="schedule-item" key={sch.id}>
            <div className="schedule-day">
              <div className="day-name">{sch.day_of_week ? sch.day_of_week.slice(0, 3) : getDayName(sch.start_time)}</div>
              <div className="day-sub" style={{ fontSize: '10px' }}>{sch.start_time ? new Date(sch.start_time).toLocaleDateString('id-ID', {day: 'numeric', month: 'short'}) : sch.day_of_week}</div>
            </div>
            <div className="schedule-divider" />
            <div className="schedule-detail" style={{ flex: 1 }}>
              <h4>{sch.subject}</h4>
              <p style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <Clock size={13} /> {sch.start_time ? (formatDateTime(sch.start_time).split(',')[1] || formatDateTime(sch.start_time)) : ''} — {sch.end_time ? (formatDateTime(sch.end_time).split(',')[1] || formatDateTime(sch.end_time)) : ''} WIB
                {sch.duration && (
                  <span style={{ color: 'var(--neutral-400)', fontSize: 'var(--text-xs)' }}>({sch.duration})</span>
                )}
              </p>
            </div>

            {/* Live Class or Room Badge */}
            {sch.meeting_link ? (
              <a
                href={sch.meeting_link}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-sm live-class-btn"
                id={`join-live-class-${sch.id}`}
              >
                <Video size={14} />
                Join Live Class
                <ExternalLink size={12} />
              </a>
            ) : (
              <div style={{
                padding: 'var(--space-2) var(--space-3)',
                background: 'rgba(139,115,85,0.08)',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--text-sm)',
                color: 'var(--primary-dark)',
                fontWeight: 500,
                display: 'flex', alignItems: 'center', gap: 4
              }}>
                <MapPin size={12} /> Ruang Kelas
              </div>
            )}
          </div>
        ))}
      </div>

      {schedule.length === 0 && (
        <div className="empty-state">
          <Clock size={48} style={{ color: 'var(--neutral-300)' }} />
          <h3>Belum Ada Jadwal</h3>
          <p>Jadwal kelas Anda belum diatur. Silakan hubungi admin.</p>
        </div>
      )}
    </div>
  );
}
