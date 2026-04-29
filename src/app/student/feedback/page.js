'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { formatDateTime } from '@/lib/data';
import { MessageSquare } from 'lucide-react';
import { createClient } from '@/lib/supabase/browser-client';

export default function StudentFeedbackPage() {
  const { user } = useAuth();
  const [studentFeedback, setStudentFeedback] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchFeedback = async () => {
      const supabase = createClient();
      
      const { data: studentData } = await supabase
        .from('students')
        .select('id')
        .eq('user_id', user.id)
        .single();
        
      if (studentData) {
        const { data } = await supabase
          .from('feedbacks')
          .select('*, admin:admin_id(name)')
          .eq('student_id', studentData.id)
          .order('created_at', { ascending: false });
          
        if (data) setStudentFeedback(data);
      }
      setLoading(false);
    };

    fetchFeedback();
  }, [user]);

  if (loading) {
    return <div style={{ padding: 'var(--space-8)', textAlign: 'center' }}>Memuat feedback...</div>;
  }

  return (
    <div className="animate-fadeIn">
      <div className="dashboard-header">
        <div>
          <h1>Personal Feedback</h1>
          <p>Catatan dan arahan personal dari pengajar untuk perkembangan belajar Anda</p>
        </div>
      </div>

      {studentFeedback.length > 0 ? (
        <div className="feedback-timeline">
          {studentFeedback.map((fb) => (
            <div className="feedback-item" key={fb.id}>
              <div className="feedback-meta">
                <span className="author">{fb.admin?.name || 'Admin'}</span>
                <span className="date">{formatDateTime(fb.created_at)}</span>
              </div>
              <div className="feedback-content">{fb.message}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <MessageSquare size={48} style={{ color: 'var(--neutral-300)' }} />
          <h3>Belum Ada Feedback</h3>
          <p>Pengajar Anda belum memberikan feedback. Feedback akan muncul di sini setelah sesi bimbingan.</p>
        </div>
      )}
    </div>
  );
}
