'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function NoticeCard({ notice, onReadToggle }) {
  const router = useRouter();
  const [isRead, setIsRead] = useState(notice.is_read === 1);
  const [isFavorite, setIsFavorite] = useState(notice.is_favorite === 1);

  const handleReadToggle = async () => {
    try {
      const method = isRead ? 'DELETE' : 'POST';
      const response = await fetch(`/api/notices/${notice.id}/read`, {
        method,
      });

      if (response.ok) {
        setIsRead(!isRead);
        if (onReadToggle) onReadToggle();
      }
    } catch (error) {
      console.error('Error toggling read status:', error);
    }
  };

  const handleTitleClick = () => {
    router.push(`/notices/${notice.id}`);
  };

  const handleFavoriteToggle = async (e) => {
    e.stopPropagation();
    try {
      const method = isFavorite ? 'DELETE' : 'POST';
      const response = await fetch(`/api/notices/${notice.id}/favorite`, {
        method,
      });

      if (response.ok) {
        setIsFavorite(!isFavorite);
        if (onReadToggle) onReadToggle();
      }
    } catch (error) {
      console.error('Error toggling favorite:', error);
    }
  };

  const isExpired = notice.deadline && new Date(notice.deadline) < new Date();
  const daysUntilDeadline = notice.deadline 
    ? Math.ceil((new Date(notice.deadline) - new Date()) / (1000 * 60 * 60 * 24))
    : null;

  return (
    <div 
      className={`border rounded-lg p-4 mb-4 transition-all ${
        isRead ? 'bg-gray-50 opacity-75' : 'bg-white'
      } ${isExpired ? 'border-red-300' : 'border-gray-200'} hover:shadow-md`}
    >
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h3 
              className={`text-lg font-semibold cursor-pointer hover:text-blue-600 transition ${
                isRead ? 'text-gray-600' : 'text-gray-900'
              }`}
              onClick={handleTitleClick}
            >
              {notice.title}
            </h3>
            {isRead && (
              <span className="text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded">
                읽음
              </span>
            )}
            <button
              onClick={handleFavoriteToggle}
              className="text-xl hover:scale-110 transition"
              title={isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
            >
              {isFavorite ? '⭐' : '☆'}
            </button>
          </div>
          
          <div className="flex items-center gap-3 text-sm text-gray-600 mb-2">
            <span className={`px-2 py-1 rounded text-xs font-medium ${
              notice.category === '장학' ? 'bg-yellow-100 text-yellow-800' :
              notice.category === '취업' ? 'bg-purple-100 text-purple-800' :
              notice.category === '학사' ? 'bg-blue-100 text-blue-800' :
              notice.category === '행사' ? 'bg-pink-100 text-pink-800' :
              'bg-gray-100 text-gray-800'
            }`}>
              {notice.category === '장학' ? '💰' :
               notice.category === '취업' ? '💼' :
               notice.category === '학사' ? '📚' :
               notice.category === '행사' ? '🎉' : '📌'} {notice.category}
            </span>
            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">
              {notice.source_name}
            </span>
            {notice.deadline && (
              <span className={`px-2 py-1 rounded text-xs ${
                isExpired 
                  ? 'bg-red-100 text-red-800' 
                  : daysUntilDeadline <= 3
                  ? 'bg-orange-100 text-orange-800'
                  : 'bg-green-100 text-green-800'
              }`}>
                {isExpired 
                  ? '마감됨' 
                  : `마감: ${notice.deadline} (D-${daysUntilDeadline})`
                }
              </span>
            )}
            <span className="text-xs text-gray-500">
              {new Date(notice.created_at).toLocaleDateString('ko-KR')}
            </span>
          </div>

          {/* 내용 미리보기 */}
          <div className="mt-2 text-sm text-gray-600 line-clamp-2">
            {notice.content}
          </div>
        </div>

        <div className="flex flex-col gap-2 ml-4">
          <button
            onClick={handleTitleClick}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded text-sm transition whitespace-nowrap"
          >
            자세히 보기
          </button>
          <button
            onClick={handleReadToggle}
            className={`px-4 py-2 rounded text-sm transition whitespace-nowrap ${
              isRead
                ? 'bg-gray-200 hover:bg-gray-300 text-gray-700'
                : 'bg-green-500 hover:bg-green-600 text-white'
            }`}
          >
            {isRead ? '읽지 않음' : '읽음'}
          </button>
        </div>
      </div>
    </div>
  );
}
