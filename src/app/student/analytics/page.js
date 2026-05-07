'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth';
import { createClient } from '@/lib/supabase/browser-client';
import { BarChart3, TrendingUp, AlertCircle, BookOpen, CheckCircle, XCircle } from 'lucide-react';
import Link from 'next/link';

export default function AnalyticsDashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [topicStats, setTopicStats] = useState([]);
  const [overallScore, setOverallScore] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  
  useEffect(() => {
    if (!user) return;
    
    const fetchAnalytics = async () => {
      const supabase = createClient();
      
      const { data: student } = await supabase
        .from('students')
        .select('id')
        .eq('user_id', user.id)
        .single();
        
      if (student) {
        // Fetch all attempts and their answers
        const { data: attempts } = await supabase
          .from('tryout_attempts')
          .select('id, score')
          .eq('student_id', student.id)
          .eq('status', 'completed');
          
        if (attempts && attempts.length > 0) {
          const attemptIds = attempts.map(a => a.id);
          const avgScore = attempts.reduce((acc, curr) => acc + (curr.score || 0), 0) / attempts.length;
          setOverallScore(Math.round(avgScore));
          
          // Fetch all answers with question metadata
          const { data: answers } = await supabase
            .from('student_answers')
            .select('is_correct, questions(topik, tingkat_kesulitan)')
            .in('attempt_id', attemptIds);
            
          if (answers) {
            setTotalQuestions(answers.length);
            
            // Group by topic
            const topicMap = {};
            answers.forEach(ans => {
              const topic = ans.questions?.topik || 'Umum';
              if (!topicMap[topic]) {
                topicMap[topic] = { total: 0, correct: 0 };
              }
              topicMap[topic].total += 1;
              if (ans.is_correct) {
                topicMap[topic].correct += 1;
              }
            });
            
            const statsArray = Object.keys(topicMap).map(topic => ({
              topic,
              total: topicMap[topic].total,
              correct: topicMap[topic].correct,
              percentage: Math.round((topicMap[topic].correct / topicMap[topic].total) * 100)
            })).sort((a, b) => b.percentage - a.percentage);
            
            setTopicStats(statsArray);
          }
        }
      }
      setLoading(false);
    };
    
    fetchAnalytics();
  }, [user]);

  if (loading) {
    return <div style={{ padding: 'var(--space-10)', textAlign: 'center' }}>Memuat analitik...</div>;
  }

  return (
    <div className="animate-fadeIn">
      <div className="dashboard-header" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <BarChart3 size={24} style={{ color: 'var(--primary)' }} />
            Dashboard Analitik & Diagnostik
          </h1>
          <p>Pantau perkembangan Anda berdasarkan topik soal dari seluruh Tryout</p>
        </div>
      </div>

      {totalQuestions === 0 ? (
        <div className="card" style={{ padding: 'var(--space-10)', textAlign: 'center' }}>
          <AlertCircle size={48} style={{ color: 'var(--neutral-400)', margin: '0 auto var(--space-4)' }} />
          <h3>Belum Ada Data Analitik</h3>
          <p style={{ color: 'var(--neutral-500)', marginBottom: 'var(--space-5)' }}>
            Selesaikan minimal satu Tryout untuk melihat analisis performa Anda berdasarkan topik.
          </p>
          <Link href="/student/tryout" className="btn btn-primary">
            Lihat Daftar Tryout
          </Link>
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}>
            <div className="card" style={{ padding: 'var(--space-5)', textAlign: 'center', borderBottom: '4px solid var(--primary)' }}>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-500)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>Rata-rata Skor Tryout</div>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--neutral-800)' }}>{overallScore}</div>
            </div>
            <div className="card" style={{ padding: 'var(--space-5)', textAlign: 'center', borderBottom: '4px solid #3b82f6' }}>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-500)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>Total Soal Dikerjakan</div>
              <div style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--neutral-800)' }}>{totalQuestions}</div>
            </div>
          </div>

          <h3 style={{ marginBottom: 'var(--space-4)' }}>Analisis Penguasaan Topik</h3>
          <div className="card" style={{ padding: 'var(--space-5)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {topicStats.map(stat => {
                const isWeak = stat.percentage < 60;
                const isStrong = stat.percentage >= 80;
                const color = isStrong ? '#22c55e' : isWeak ? '#ef4444' : '#eab308';
                
                return (
                  <div key={stat.topic} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--neutral-800)' }}>{stat.topic}</div>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-500)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <CheckCircle size={12} style={{ color: '#22c55e' }} /> {stat.correct} benar 
                          <span style={{ color: 'var(--cream-200)' }}>|</span> 
                          <XCircle size={12} style={{ color: '#ef4444' }} /> {stat.total - stat.correct} salah
                        </div>
                      </div>
                      <div style={{ fontWeight: 700, color }}>{stat.percentage}%</div>
                    </div>
                    <div style={{ width: '100%', height: 8, background: 'var(--cream-100)', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{ width: `${stat.percentage}%`, height: '100%', background: color, borderRadius: 4 }} />
                    </div>
                    {isWeak && (
                      <div style={{ fontSize: 'var(--text-xs)', color: '#ef4444', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                        <TrendingUp size={12} /> Perlu ditingkatkan
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
