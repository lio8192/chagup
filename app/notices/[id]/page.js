'use client';

import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import Link from 'next/link';

export default function NoticeDetailPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isRead, setIsRead] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (session && params.id) {
      fetchNotice();
    }
  }, [session, params.id]);

  const fetchNotice = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/notices/${params.id}`);
      if (response.ok) {
        const data = await response.json();
        setNotice(data);
        setIsRead(data.is_read === 1);
        setIsFavorite(data.is_favorite === 1);
        
        // 자동으로 읽음 처리
        if (data.is_read === 0) {
          await handleMarkAsRead();
        }
      } else if (response.status === 404) {
        alert('공고를 찾을 수 없습니다.');
        router.push('/');
      }
    } catch (error) {
      console.error('Error fetching notice:', error);
      alert('공고를 불러오는 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async () => {
    try {
      const response = await fetch(`/api/notices/${params.id}/read`, {
        method: 'POST',
      });
      if (response.ok) {
        setIsRead(true);
      }
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const handleToggleRead = async () => {
    try {
      const method = isRead ? 'DELETE' : 'POST';
      const response = await fetch(`/api/notices/${params.id}/read`, {
        method,
      });

      if (response.ok) {
        setIsRead(!isRead);
      }
    } catch (error) {
      console.error('Error toggling read status:', error);
    }
  };

  const handleToggleFavorite = async () => {
    try {
      const method = isFavorite ? 'DELETE' : 'POST';
      const response = await fetch(`/api/notices/${params.id}/favorite`, {
        method,
      });

      if (response.ok) {
        setIsFavorite(!isFavorite);
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  };

  if (status === 'loading' || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">로딩 중...</div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <div className="text-gray-600">공고를 불러오는 중...</div>
          </div>
        </main>
      </div>
    );
  }

  if (!notice) {
    return (
      <div className="min-h-screen bg-gray-100">
        <Navbar />
        <main className="container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <div className="text-gray-600">공고를 찾을 수 없습니다.</div>
          </div>
        </main>
      </div>
    );
  }

  const isExpired = notice.deadline && new Date(notice.deadline) < new Date();
  const daysUntilDeadline = notice.deadline 
    ? Math.ceil((new Date(notice.deadline) - new Date()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* 뒤로가기 버튼 */}
          <div className="mb-4">
            <Link 
              href="/" 
              className="text-blue-600 hover:text-blue-800 flex items-center gap-2"
            >
              <span>←</span>
              <span>목록으로 돌아가기</span>
            </Link>
          </div>

          {/* 공고 카드 */}
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            {/* 헤더 */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
              <div className="flex items-start justify-between mb-4">
                <h1 className="text-3xl font-bold flex-1">
                  {notice.title}
                </h1>
                {isRead && (
                  <span className="bg-white text-blue-600 text-sm px-3 py-1 rounded-full font-medium ml-4">
                    읽음
                  </span>
                )}
              </div>
              
              <div className="flex flex-wrap gap-3 text-sm">
                <span className={`px-3 py-1 rounded font-medium ${
                  notice.category === '장학' ? 'bg-yellow-400 text-yellow-900' :
                  notice.category === '취업' ? 'bg-purple-400 text-purple-900' :
                  notice.category === '학사' ? 'bg-blue-400 text-blue-900' :
                  notice.category === '행사' ? 'bg-pink-400 text-pink-900' :
                  'bg-gray-400 text-gray-900'
                }`}>
                  {notice.category === '장학' ? '💰' :
                   notice.category === '취업' ? '💼' :
                   notice.category === '학사' ? '📚' :
                   notice.category === '행사' ? '🎉' : '📌'} {notice.category}
                </span>
                <span className="bg-white/20 px-3 py-1 rounded">
                  {notice.source_name}
                </span>
                {notice.deadline && (
                  <span className={`px-3 py-1 rounded font-medium ${
                    isExpired 
                      ? 'bg-red-500 text-white' 
                      : daysUntilDeadline <= 3
                      ? 'bg-orange-400 text-white'
                      : 'bg-white/20'
                  }`}>
                    {isExpired 
                      ? '마감됨' 
                      : `마감: ${notice.deadline} (D-${daysUntilDeadline})`
                    }
                  </span>
                )}
                <span className="bg-white/20 px-3 py-1 rounded">
                  {new Date(notice.created_at).toLocaleDateString('ko-KR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </span>
                {notice.author_name && (
                  <span className="bg-white/20 px-3 py-1 rounded">
                    작성자: {notice.author_name}
                  </span>
                )}
              </div>
            </div>

            {/* 대상 학과 */}
            {notice.departments && notice.departments.length > 0 && (
              <div className="px-8 py-4 bg-gray-50 border-b">
                <h3 className="text-sm font-medium text-gray-700 mb-2">📢 대상 학과</h3>
                <div className="flex flex-wrap gap-2">
                  {notice.departments.map((dept) => (
                    <span key={dept.id} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-medium">
                      {dept.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* 본문 */}
            <div className="p-8">
              <div className="prose max-w-none">
                <div className="text-gray-800 text-lg leading-relaxed whitespace-pre-wrap">
                  {notice.content}
                </div>
              </div>
            </div>

            {/* 푸터 */}
            <div className="bg-gray-50 px-8 py-4 border-t flex justify-between items-center">
              <div className="text-sm text-gray-600">
                {notice.read_at && (
                  <span>
                    읽은 시간: {new Date(notice.read_at).toLocaleDateString('ko-KR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleToggleFavorite}
                  className={`px-4 py-2 rounded transition flex items-center gap-2 ${
                    isFavorite
                      ? 'bg-yellow-400 hover:bg-yellow-500 text-white'
                      : 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                  }`}
                >
                  <span className="text-lg">{isFavorite ? '⭐' : '☆'}</span>
                  <span>{isFavorite ? '즐겨찾기 해제' : '즐겨찾기'}</span>
                </button>
                <button
                  onClick={handleToggleRead}
                  className={`px-4 py-2 rounded transition ${
                    isRead
                      ? 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                      : 'bg-blue-500 hover:bg-blue-600 text-white'
                  }`}
                >
                  {isRead ? '읽지 않음으로 표시' : '읽음으로 표시'}
                </button>
              </div>
            </div>
          </div>

          {/* 안내 메시지 */}
          {isExpired && (
            <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-800 font-medium">
                ⚠️ 이 공고는 마감되었습니다.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

