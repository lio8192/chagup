'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';

export default function CrawlersManagePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [crawlers, setCrawlers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCrawler, setEditingCrawler] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    description: '',
    targetType: 'department',
    targetId: '',
    isActive: true,
    cronSchedule: '0 9 * * *',
  });

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'admin') {
      alert('관리자만 접근할 수 있습니다.');
      router.push('/');
    }
  }, [status, session, router]);

  useEffect(() => {
    if (session?.user?.role === 'admin') {
      fetchData();
    }
  }, [session]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [crawlersRes, deptsRes, orgsRes] = await Promise.all([
        fetch('/api/crawlers'),
        fetch('/api/departments'),
        fetch('/api/organizations'),
      ]);

      if (crawlersRes.ok) {
        const crawlersData = await crawlersRes.json();
        setCrawlers(crawlersData);
      }

      if (deptsRes.ok) {
        const deptsData = await deptsRes.json();
        setDepartments(deptsData);
      }

      if (orgsRes.ok) {
        const orgsData = await orgsRes.json();
        setOrganizations(orgsData);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (crawler = null) => {
    if (crawler) {
      setEditingCrawler(crawler);
      setFormData({
        name: crawler.name,
        url: crawler.url,
        description: crawler.description || '',
        targetType: crawler.target_type,
        targetId: crawler.target_id.toString(),
        isActive: crawler.is_active === 1,
        cronSchedule: crawler.cron_schedule || '0 9 * * *',
      });
    } else {
      setEditingCrawler(null);
      setFormData({
        name: '',
        url: '',
        description: '',
        targetType: 'department',
        targetId: '',
        isActive: true,
        cronSchedule: '0 9 * * *',
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingCrawler(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const url = editingCrawler
        ? `/api/crawlers/${editingCrawler.id}`
        : '/api/crawlers';
      const method = editingCrawler ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          url: formData.url,
          description: formData.description,
          targetType: formData.targetType,
          targetId: parseInt(formData.targetId),
          isActive: formData.isActive,
          cronSchedule: formData.cronSchedule,
        }),
      });

      if (response.ok) {
        alert(editingCrawler ? '크롤링이 수정되었습니다.' : '크롤링이 등록되었습니다.');
        handleCloseModal();
        fetchData();
      } else {
        const data = await response.json();
        alert(data.error || '오류가 발생했습니다.');
      }
    } catch (error) {
      console.error('Error saving crawler:', error);
      alert('오류가 발생했습니다.');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('정말 삭제하시겠습니까?')) return;

    try {
      const response = await fetch(`/api/crawlers/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        alert('크롤링이 삭제되었습니다.');
        fetchData();
      }
    } catch (error) {
      console.error('Error deleting crawler:', error);
      alert('삭제 중 오류가 발생했습니다.');
    }
  };

  const handleToggle = async (id) => {
    try {
      const response = await fetch(`/api/crawlers/${id}`, {
        method: 'PATCH',
      });

      if (response.ok) {
        fetchData();
      }
    } catch (error) {
      console.error('Error toggling crawler:', error);
      alert('상태 변경 중 오류가 발생했습니다.');
    }
  };

  if (status === 'loading' || !session || session.user.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">로딩 중...</div>
      </div>
    );
  }

  const targets = formData.targetType === 'department' ? departments : organizations;

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              크롤링 관리
            </h1>
            <p className="text-gray-600">
              공고 자동 수집을 위한 크롤링 설정을 관리합니다
            </p>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition font-medium"
          >
            + 크롤링 추가
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <div className="text-gray-600">불러오는 중...</div>
          </div>
        ) : crawlers.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <div className="text-gray-600">등록된 크롤링이 없습니다.</div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    상태
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    크롤링 이름
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    URL
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    라우팅 대상
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    스케줄
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    작업
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {crawlers.map((crawler) => (
                  <tr key={crawler.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => handleToggle(crawler.id)}
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          crawler.is_active === 1
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {crawler.is_active === 1 ? '활성' : '비활성'}
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {crawler.name}
                      </div>
                      {crawler.description && (
                        <div className="text-sm text-gray-500">
                          {crawler.description}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-blue-600 truncate max-w-xs">
                        {crawler.url}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {crawler.target_name}
                      </div>
                      <div className="text-xs text-gray-500">
                        {crawler.target_type === 'department' ? '학과' : '조직'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {crawler.cron_schedule || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleOpenModal(crawler)}
                        className="text-blue-600 hover:text-blue-900 mr-4"
                      >
                        수정
                      </button>
                      <button
                        onClick={() => handleDelete(crawler.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        삭제
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 안내 정보 */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 mb-2">💡 크롤링 설정 안내</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• <strong>URL</strong>: 크롤링할 웹페이지 주소를 입력합니다.</li>
            <li>• <strong>라우팅 대상</strong>: 크롤링한 공고가 어느 학과/조직으로 전달될지 설정합니다.</li>
            <li>• <strong>스케줄</strong>: Cron 표현식으로 크롤링 주기를 설정합니다. (예: 0 9 * * * = 매일 오전 9시)</li>
          </ul>
        </div>
      </main>

      {/* 모달 */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <h2 className="text-2xl font-bold mb-6">
                {editingCrawler ? '크롤링 수정' : '크롤링 추가'}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    크롤링 이름 *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="예: 컴퓨터공학과 공지사항"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    크롤링 URL *
                  </label>
                  <input
                    type="url"
                    required
                    value={formData.url}
                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="https://example.com/notices"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    설명
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="크롤링에 대한 간단한 설명"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    라우팅 대상 유형 *
                  </label>
                  <select
                    required
                    value={formData.targetType}
                    onChange={(e) => setFormData({ ...formData, targetType: e.target.value, targetId: '' })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="department">학과</option>
                    <option value="organization">조직 (사업단/부서/부처)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    라우팅 대상 *
                  </label>
                  <select
                    required
                    value={formData.targetId}
                    onChange={(e) => setFormData({ ...formData, targetId: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">선택하세요</option>
                    {targets.map((target) => (
                      <option key={target.id} value={target.id}>
                        {target.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Cron 스케줄
                  </label>
                  <input
                    type="text"
                    value={formData.cronSchedule}
                    onChange={(e) => setFormData({ ...formData, cronSchedule: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="0 9 * * *"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    예: 0 9 * * * (매일 오전 9시), 0 */6 * * * (6시간마다)
                  </p>
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  />
                  <label htmlFor="isActive" className="ml-2 text-sm text-gray-700">
                    활성화
                  </label>
                </div>

                <div className="flex gap-4 pt-4">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium py-2 px-4 rounded-md transition"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition"
                  >
                    {editingCrawler ? '수정' : '등록'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

