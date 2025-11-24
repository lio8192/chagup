'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';

export default function NewNoticePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [departments, setDepartments] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: '학사',
    deadline: '',
    sourceType: 'department',
    sourceId: '',
    departmentIds: [],
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'admin') {
      alert('관리자만 공고를 등록할 수 있습니다.');
      router.push('/');
    }
  }, [status, session, router]);

  useEffect(() => {
    if (session?.user?.role === 'admin') {
      fetchData();
      // 기본값으로 사용자의 학과 설정
      setFormData(prev => ({
        ...prev,
        sourceId: session.user.departmentId.toString(),
      }));
    }
  }, [session]);

  const fetchData = async () => {
    try {
      const [deptsResponse, orgsResponse] = await Promise.all([
        fetch('/api/departments'),
        fetch('/api/organizations'),
      ]);

      if (deptsResponse.ok) {
        const deptsData = await deptsResponse.json();
        setDepartments(deptsData);
      }

      if (orgsResponse.ok) {
        const orgsData = await orgsResponse.json();
        setOrganizations(orgsData);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.departmentIds.length === 0) {
      alert('최소 하나 이상의 대상 학과를 선택해주세요.');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/notices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          sourceId: parseInt(formData.sourceId),
          departmentIds: formData.departmentIds.map(id => parseInt(id)),
        }),
      });

      if (response.ok) {
        alert('공고가 등록되었습니다.');
        router.push('/');
      } else {
        const data = await response.json();
        alert(data.error || '공고 등록 중 오류가 발생했습니다.');
      }
    } catch (error) {
      console.error('Error creating notice:', error);
      alert('공고 등록 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  if (status === 'loading' || !session || session.user.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">로딩 중...</div>
      </div>
    );
  }

  const sources = formData.sourceType === 'department' ? departments : organizations;

  const handleDepartmentToggle = (deptId) => {
    setFormData(prev => ({
      ...prev,
      departmentIds: prev.departmentIds.includes(deptId)
        ? prev.departmentIds.filter(id => id !== deptId)
        : [...prev.departmentIds, deptId]
    }));
  };

  const handleSelectAllDepartments = () => {
    if (formData.departmentIds.length === departments.length) {
      setFormData(prev => ({ ...prev, departmentIds: [] }));
    } else {
      setFormData(prev => ({ ...prev, departmentIds: departments.map(d => d.id) }));
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              공고 등록
            </h1>
            <p className="text-gray-600">
              새로운 공고를 등록하세요
            </p>
          </div>

          <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                제목 *
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="공고 제목을 입력하세요"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                카테고리 *
              </label>
              <select
                required
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="장학">💰 장학</option>
                <option value="취업">💼 취업</option>
                <option value="학사">📚 학사</option>
                <option value="행사">🎉 행사</option>
                <option value="기타">📌 기타</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                내용 *
              </label>
              <textarea
                required
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                rows={8}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="공고 내용을 입력하세요"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                마감일
              </label>
              <input
                type="date"
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                발행 주체 유형 *
              </label>
              <select
                required
                value={formData.sourceType}
                onChange={(e) => setFormData({ ...formData, sourceType: e.target.value, sourceId: '' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="department">학과</option>
                <option value="organization">조직 (사업단/부서/부처)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                발행 주체 *
              </label>
              <select
                required
                value={formData.sourceId}
                onChange={(e) => setFormData({ ...formData, sourceId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">선택하세요</option>
                {sources.map((source) => (
                  <option key={source.id} value={source.id}>
                    {source.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  대상 학과 * (복수 선택 가능)
                </label>
                <button
                  type="button"
                  onClick={handleSelectAllDepartments}
                  className="text-xs text-blue-600 hover:text-blue-700"
                >
                  {formData.departmentIds.length === departments.length ? '전체 해제' : '전체 선택'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 p-3 border border-gray-300 rounded-md max-h-48 overflow-y-auto">
                {departments.map((dept) => (
                  <label
                    key={dept.id}
                    className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded"
                  >
                    <input
                      type="checkbox"
                      checked={formData.departmentIds.includes(dept.id)}
                      onChange={() => handleDepartmentToggle(dept.id)}
                      className="w-4 h-4"
                    />
                    <span className="text-sm">{dept.name}</span>
                  </label>
                ))}
              </div>
              {formData.departmentIds.length > 0 && (
                <p className="text-xs text-gray-600 mt-1">
                  {formData.departmentIds.length}개 학과 선택됨
                </p>
              )}
            </div>

            <div className="flex gap-4 pt-4">
              <button
                type="button"
                onClick={() => router.push('/')}
                className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium py-2 px-4 rounded-md transition"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition disabled:bg-gray-400"
              >
                {loading ? '등록 중...' : '등록하기'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

