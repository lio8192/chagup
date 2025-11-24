import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
const { getDb } = require('@/lib/db');

// 크롤링 목록 조회
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    // 관리자만 조회 가능
    if (session.user.role !== 'admin') {
      return NextResponse.json({ error: '관리자만 접근할 수 있습니다.' }, { status: 403 });
    }

    const db = getDb();
    const crawlers = db.prepare(`
      SELECT 
        c.*,
        CASE 
          WHEN c.target_type = 'department' THEN d.name
          WHEN c.target_type = 'organization' THEN o.name
        END as target_name
      FROM crawlers c
      LEFT JOIN departments d ON c.target_type = 'department' AND c.target_id = d.id
      LEFT JOIN organizations o ON c.target_type = 'organization' AND c.target_id = o.id
      ORDER BY c.created_at DESC
    `).all();

    return NextResponse.json(crawlers);
  } catch (error) {
    console.error('Get crawlers error:', error);
    return NextResponse.json(
      { error: '크롤링 목록을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// 크롤링 등록
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    // 관리자만 등록 가능
    if (session.user.role !== 'admin') {
      return NextResponse.json({ error: '관리자만 접근할 수 있습니다.' }, { status: 403 });
    }

    const { name, url, description, targetType, targetId, isActive, cronSchedule } = await request.json();

    if (!name || !url || !targetType || !targetId) {
      return NextResponse.json(
        { error: '필수 필드를 입력해주세요.' },
        { status: 400 }
      );
    }

    const db = getDb();
    const result = db.prepare(`
      INSERT INTO crawlers (name, url, description, target_type, target_id, is_active, cron_schedule) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      name, 
      url, 
      description || null, 
      targetType, 
      targetId, 
      isActive ? 1 : 0, 
      cronSchedule || null
    );

    return NextResponse.json(
      { 
        message: '크롤링이 등록되었습니다.',
        crawlerId: result.lastInsertRowid 
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create crawler error:', error);
    return NextResponse.json(
      { error: '크롤링 등록 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

