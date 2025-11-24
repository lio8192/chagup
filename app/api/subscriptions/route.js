import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
const { getDb } = require('@/lib/db');

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const userId = session.user.id;
    const db = getDb();

    const subscriptions = db.prepare(`
      SELECT s.*, o.name, o.type, o.description
      FROM user_subscriptions s
      JOIN organizations o ON s.organization_id = o.id
      WHERE s.user_id = ?
      ORDER BY o.name
    `).all(userId);

    return NextResponse.json(subscriptions);
  } catch (error) {
    console.error('Get subscriptions error:', error);
    return NextResponse.json(
      { error: '구독 목록을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const { organizationId } = await request.json();
    if (!organizationId) {
      return NextResponse.json(
        { error: '조직 ID가 필요합니다.' },
        { status: 400 }
      );
    }

    const userId = session.user.id;
    const db = getDb();

    // 이미 구독 중인지 확인
    const existing = db.prepare(`
      SELECT id FROM user_subscriptions WHERE user_id = ? AND organization_id = ?
    `).get(userId, organizationId);

    if (existing) {
      return NextResponse.json(
        { error: '이미 구독 중입니다.' },
        { status: 400 }
      );
    }

    // 구독 추가
    const result = db.prepare(`
      INSERT INTO user_subscriptions (user_id, organization_id) VALUES (?, ?)
    `).run(userId, organizationId);

    return NextResponse.json(
      { 
        message: '구독이 추가되었습니다.',
        subscriptionId: result.lastInsertRowid 
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Subscribe error:', error);
    return NextResponse.json(
      { error: '구독 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

