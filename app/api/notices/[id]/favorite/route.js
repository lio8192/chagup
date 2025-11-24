import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
const { getDb } = require('@/lib/db');

// 즐겨찾기 추가
export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const noticeId = params.id;
    const userId = session.user.id;

    const db = getDb();

    // 이미 즐겨찾기가 되어있는지 확인
    const existing = db.prepare(`
      SELECT id FROM notice_favorites WHERE user_id = ? AND notice_id = ?
    `).get(userId, noticeId);

    if (existing) {
      return NextResponse.json({ message: '이미 즐겨찾기에 추가되어 있습니다.' });
    }

    // 즐겨찾기 추가
    db.prepare(`
      INSERT INTO notice_favorites (user_id, notice_id) VALUES (?, ?)
    `).run(userId, noticeId);

    return NextResponse.json({ message: '즐겨찾기에 추가되었습니다.' });
  } catch (error) {
    console.error('Add favorite error:', error);
    return NextResponse.json(
      { error: '즐겨찾기 추가 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// 즐겨찾기 삭제
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const noticeId = params.id;
    const userId = session.user.id;

    const db = getDb();

    // 즐겨찾기 제거
    db.prepare(`
      DELETE FROM notice_favorites WHERE user_id = ? AND notice_id = ?
    `).run(userId, noticeId);

    return NextResponse.json({ message: '즐겨찾기에서 제거되었습니다.' });
  } catch (error) {
    console.error('Remove favorite error:', error);
    return NextResponse.json(
      { error: '즐겨찾기 제거 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

