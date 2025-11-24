import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
const { getDb } = require('@/lib/db');

export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const subscriptionId = params.id;
    const userId = session.user.id;

    const db = getDb();

    // 본인의 구독인지 확인 후 삭제
    const result = db.prepare(`
      DELETE FROM user_subscriptions WHERE id = ? AND user_id = ?
    `).run(subscriptionId, userId);

    if (result.changes === 0) {
      return NextResponse.json(
        { error: '구독을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: '구독이 취소되었습니다.' });
  } catch (error) {
    console.error('Unsubscribe error:', error);
    return NextResponse.json(
      { error: '구독 취소 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

