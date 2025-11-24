'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';

export default function SubscriptionsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [subscriptions, setSubscriptions] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrg, setSelectedOrg] = useState('');

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (session) {
      fetchData();
    }
  }, [session]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [subsResponse, orgsResponse] = await Promise.all([
        fetch('/api/subscriptions'),
        fetch('/api/organizations'),
      ]);

      if (subsResponse.ok) {
        const subsData = await subsResponse.json();
        setSubscriptions(subsData);
      }

      if (orgsResponse.ok) {
        const orgsData = await orgsResponse.json();
        setOrganizations(orgsData);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async () => {
    if (!selectedOrg) return;

    try {
      const response = await fetch('/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId: parseInt(selectedOrg) }),
      });

      if (response.ok) {
        alert('구독이 추가되었습니다.');
        setSelectedOrg('');
        fetchData();
      } else {
        const data = await response.json();
        alert(data.error || '구독 추가 중 오류가 발생했습니다.');
      }
    } catch (error) {
      console.error('Error subscribing:', error);
      alert('구독 추가 중 오류가 발생했습니다.');
    }
  };

  const handleUnsubscribe = async (subscriptionId) => {
    if (!confirm('정말 구독을 취소하시겠습니까?')) return;

    try {
      const response = await fetch(`/api/subscriptions/${subscriptionId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        alert('구독이 취소되었습니다.');
        fetchData();
      }
    } catch (error) {
      console.error('Error unsubscribing:', error);
      alert('구독 취소 중 오류가 발생했습니다.');
    }
  };

  const getOrgTypeLabel = (type) => {
    const types = {
      division: '사업단',
      department: '부서',
      bureau: '부처',
    };
    return types[type] || type;
  };

  if (status === 'loading' || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">로딩 중...</div>
      </div>
    );
  }

  const subscribedOrgIds = subscriptions.map(s => s.organization_id);
  const availableOrgs = organizations.filter(org => !subscribedOrgIds.includes(org.id));

  return (
    <div className="min-h-screen bg-gray-100">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            구독 관리
          </h1>
          <p className="text-gray-600">
            추가로 구독할 사업단, 부서, 부처를 관리하세요
          </p>
        </div>

        {/* 새 구독 추가 */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">새 구독 추가</h2>
          <div className="flex gap-4">
            <select
              value={selectedOrg}
              onChange={(e) => setSelectedOrg(e.target.value)}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">조직을 선택하세요</option>
              {availableOrgs.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name} ({getOrgTypeLabel(org.type)})
                </option>
              ))}
            </select>
            <button
              onClick={handleSubscribe}
              disabled={!selectedOrg}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md transition disabled:bg-gray-400"
            >
              구독하기
            </button>
          </div>
        </div>

        {/* 현재 구독 목록 */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold">현재 구독 중인 조직</h2>
          </div>
          
          {loading ? (
            <div className="p-6 text-center text-gray-600">
              불러오는 중...
            </div>
          ) : subscriptions.length === 0 ? (
            <div className="p-6 text-center text-gray-600">
              구독 중인 조직이 없습니다.
            </div>
          ) : (
            <div className="divide-y">
              {subscriptions.map((sub) => (
                <div key={sub.id} className="p-6 flex justify-between items-start hover:bg-gray-50 transition">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {sub.name}
                      </h3>
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                        {getOrgTypeLabel(sub.type)}
                      </span>
                    </div>
                    {sub.description && (
                      <p className="text-sm text-gray-600 mb-2">
                        {sub.description}
                      </p>
                    )}
                    <p className="text-xs text-gray-500">
                      구독 시작: {new Date(sub.created_at).toLocaleDateString('ko-KR')}
                    </p>
                  </div>
                  <button
                    onClick={() => handleUnsubscribe(sub.id)}
                    className="ml-4 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded transition"
                  >
                    구독 취소
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 안내 메시지 */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 mb-2">💡 안내</h3>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• 기본적으로 소속 학과의 공고가 자동으로 표시됩니다.</li>
            <li>• 학과와 연관된 조직의 공고도 자동으로 표시됩니다.</li>
            <li>• 추가로 관심 있는 조직을 구독하여 더 많은 정보를 받아보세요.</li>
          </ul>
        </div>
      </main>
    </div>
  );
}

