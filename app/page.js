'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import NoticeCard from '@/components/NoticeCard';

export default function Home() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // 'all' or 'favorites'
  const [showRead, setShowRead] = useState(false);
  const [sortBy, setSortBy] = useState('deadline'); // 'deadline' or 'created'
  const [sortOrder, setSortOrder] = useState('asc'); // 'asc' or 'desc'
  const [category, setCategory] = useState('all'); // '장학', '취업', '학사', '행사', '기타', 'all'

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (session) {
      fetchNotices();
    }
  }, [session, activeTab, showRead, sortBy, sortOrder, category]);

  const fetchNotices = async () => {
    try {
      setLoading(true);
      let url;
      if (activeTab === 'favorites') {
        url = `/api/favorites?sortBy=${sortBy}&sortOrder=${sortOrder}&category=${category}`;
      } else {
        url = `/api/notices?showRead=${showRead}&sortBy=${sortBy}&sortOrder=${sortOrder}&category=${category}`;
      }
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setNotices(data);
      }
    } catch (error) {
      console.error('Error fetching notices:', error);
    } finally {
      setLoading(false);
    }
  };

  if (status === 'loading' || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">로딩 중...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            공고 목록
          </h1>
          <p className="text-gray-600">
            {session.user.departmentName} 및 구독한 조직의 공고를 확인하세요
          </p>
        </div>

        {/* 탭 메뉴 */}
        <div className="mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('all')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition ${
                  activeTab === 'all'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                📋 전체 공고
              </button>
              <button
                onClick={() => setActiveTab('favorites')}
                className={`py-4 px-1 border-b-2 font-medium text-sm transition ${
                  activeTab === 'favorites'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                ⭐ 즐겨찾기
              </button>
            </nav>
          </div>
        </div>

        <div className="mb-6 bg-white rounded-lg shadow p-4">
          <div className="flex flex-wrap items-center gap-4">
            {/* 읽은 공고 표시 (전체 공고 탭에서만) */}
            {activeTab === 'all' && (
              <>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showRead}
                    onChange={(e) => setShowRead(e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-gray-700">읽은 공고 표시</span>
                </label>
                <div className="h-6 w-px bg-gray-300"></div>
              </>
            )}

            {/* 카테고리 필터 */}
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-700 font-medium">카테고리:</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">전체</option>
                <option value="장학">💰 장학</option>
                <option value="취업">💼 취업</option>
                <option value="학사">📚 학사</option>
                <option value="행사">🎉 행사</option>
                <option value="기타">📌 기타</option>
              </select>
            </div>

            {/* 정렬 기준 */}
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-700 font-medium">정렬 기준:</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="deadline">마감일 순</option>
                <option value="created">등록일 순</option>
                {activeTab === 'favorites' && <option value="favorited">즐겨찾기 추가 순</option>}
              </select>
            </div>

            {/* 정렬 방향 */}
            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-700 font-medium">정렬 방향:</label>
              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="px-3 py-1.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="asc">
                  {sortBy === 'deadline' 
                    ? '마감일 빠른 순' 
                    : sortBy === 'favorited'
                    ? '오래된 순'
                    : '오래된 순'}
                </option>
                <option value="desc">
                  {sortBy === 'deadline' 
                    ? '마감일 늦은 순' 
                    : sortBy === 'favorited'
                    ? '최신 순'
                    : '최신 순'}
                </option>
              </select>
            </div>

            {/* 새로고침 버튼 */}
            <button
              onClick={fetchNotices}
              className="ml-auto bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded transition text-sm font-medium"
            >
              🔄 새로고침
            </button>
          </div>

          {/* 현재 적용된 필터 안내 */}
          <div className="mt-3 pt-3 border-t text-xs text-gray-500">
            <span>현재 보기: </span>
            <span className="font-medium text-gray-700">
              {activeTab === 'favorites' ? '⭐ 즐겨찾기' : '📋 전체 공고'} / {' '}
              {category === 'all' ? '전체 카테고리' : 
                category === '장학' ? '💰 장학' :
                category === '취업' ? '💼 취업' :
                category === '학사' ? '📚 학사' :
                category === '행사' ? '🎉 행사' : '📌 기타'} / {' '}
              {sortBy === 'deadline' 
                ? '마감일 순' 
                : sortBy === 'favorited'
                ? '즐겨찾기 추가 순'
                : '등록일 순'} / {' '}
              {sortOrder === 'asc' 
                ? (sortBy === 'deadline' ? '빠른 순' : '오래된 순')
                : (sortBy === 'deadline' ? '늦은 순' : '최신 순')
              }
              {activeTab === 'all' && (showRead ? ' / 읽은 공고 포함' : ' / 읽지 않은 공고만')}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="text-gray-600">공고를 불러오는 중...</div>
          </div>
        ) : notices.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <div className="text-gray-600">
              {activeTab === 'favorites' 
                ? '즐겨찾기한 공고가 없습니다.' 
                : '표시할 공고가 없습니다.'}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {notices.map((notice) => (
              <NoticeCard 
                key={notice.id} 
                notice={notice} 
                onReadToggle={fetchNotices}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

