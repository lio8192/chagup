import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
const { getDb } = require('@/lib/db');

export async function POST(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const noticeId = params.id;
    const userId = session.user.id;

    const db = getDb();

    // 이미 읽음 표시가 되어있는지 확인
    const existing = db.prepare(`
      SELECT id FROM notice_reads WHERE user_id = ? AND notice_id = ?
    `).get(userId, noticeId);

    if (existing) {
      return NextResponse.json({ message: '이미 읽음 처리된 공고입니다.' });
    }

    // 읽음 표시 추가
    db.prepare(`
      INSERT INTO notice_reads (user_id, notice_id) VALUES (?, ?)
    `).run(userId, noticeId);

    return NextResponse.json({ message: '읽음 처리되었습니다.' });
  } catch (error) {
    console.error('Mark as read error:', error);
    return NextResponse.json(
      { error: '읽음 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const noticeId = params.id;
    const userId = session.user.id;

    const db = getDb();

    // 읽음 표시 제거
    db.prepare(`
      DELETE FROM notice_reads WHERE user_id = ? AND notice_id = ?
    `).run(userId, noticeId);

    return NextResponse.json({ message: '읽지 않음으로 변경되었습니다.' });
  } catch (error) {
    console.error('Mark as unread error:', error);
    return NextResponse.json(
      { error: '읽지 않음 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

