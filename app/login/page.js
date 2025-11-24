'use client';

import { signIn } from 'next-auth/react';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await signIn('credentials', {
        email: formData.email,
        password: formData.password,
        redirect: false,
      });

      if (result?.error) {
        setError('이메일 또는 비밀번호가 올바르지 않습니다.');
      } else {
        router.push('/');
      }
    } catch (error) {
      setError('로그인 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
      <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-2 text-gray-900">
          차급
        </h1>
        <p className="text-center text-gray-600 mb-8">
          학교 정보 포탈
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              이메일
            </label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="student@school.ac.kr"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              비밀번호
            </label>
            <input
              type="password"
              required
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md transition disabled:bg-gray-400"
          >
            {loading ? '로그인 중...' : '로그인'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            계정이 없으신가요?{' '}
            <Link href="/register" className="text-blue-600 hover:text-blue-700 font-medium">
              회원가입
            </Link>
          </p>
        </div>

        <div className="mt-6 space-y-3">
          {/* 관리자 계정 */}
          <div className="p-4 bg-red-50 border border-red-200 rounded text-xs">
            <p className="font-bold text-red-900 mb-2 flex items-center gap-1">
              <span>👨‍💼</span>
              <span>관리자 계정</span>
            </p>
            <p className="text-red-800">이메일: admin@school.ac.kr</p>
            <p className="text-red-800">비밀번호: password123</p>
            <p className="text-red-600 text-[10px] mt-2">
              * 공고 등록 및 크롤링 관리 가능
            </p>
          </div>

          {/* 일반 사용자 계정 */}
          <div className="p-4 bg-gray-50 border border-gray-200 rounded text-xs">
            <p className="font-bold text-gray-900 mb-2 flex items-center gap-1">
              <span>👤</span>
              <span>일반 사용자 계정</span>
            </p>
            <p className="text-gray-700">이메일: student1@school.ac.kr</p>
            <p className="text-gray-700">비밀번호: password123</p>
            <p className="text-gray-600 text-[10px] mt-2">
              * 공고 조회 및 즐겨찾기 기능
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

