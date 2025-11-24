'use client';

import { signOut, useSession } from 'next-auth/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Navbar() {
  const { data: session } = useSession();
  const router = useRouter();

  const handleLogout = async () => {
    await signOut({ redirect: false });
    router.push('/login');
  };

  return (
    <nav className="bg-blue-600 text-white shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <Link href="/" className="text-2xl font-bold">
            차급
          </Link>
          
          {session && (
            <div className="flex items-center gap-6">
              <span className="text-sm">
                {session.user.name} ({session.user.departmentName})
                {session.user.role === 'admin' && (
                  <span className="ml-2 bg-red-500 text-white text-xs px-2 py-0.5 rounded">
                    관리자
                  </span>
                )}
              </span>
              <Link 
                href="/subscriptions" 
                className="hover:text-blue-200 transition"
              >
                구독 관리
              </Link>
              {session.user.role === 'admin' && (
                <>
                  <Link 
                    href="/notices/new" 
                    className="hover:text-blue-200 transition"
                  >
                    공고 등록
                  </Link>
                  <Link 
                    href="/admin/crawlers" 
                    className="hover:text-blue-200 transition"
                  >
                    크롤링 관리
                  </Link>
                </>
              )}
              <button
                onClick={handleLogout}
                className="bg-blue-700 hover:bg-blue-800 px-4 py-2 rounded transition"
              >
                로그아웃
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

