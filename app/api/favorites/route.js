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

    const { searchParams } = new URL(request.url);
    const sortBy = searchParams.get('sortBy') || 'deadline';
    const sortOrder = searchParams.get('sortOrder') || 'asc';
    const category = searchParams.get('category') || 'all';
    const userId = session.user.id;

    const db = getDb();

    let query = `
      SELECT 
        n.*,
        CASE 
          WHEN n.source_type = 'department' THEN d.name
          WHEN n.source_type = 'organization' THEN o.name
        END as source_name,
        CASE 
          WHEN nr.id IS NOT NULL THEN 1
          ELSE 0
        END as is_read,
        nr.read_at,
        1 as is_favorite,
        nf.created_at as favorited_at
      FROM notices n
      INNER JOIN notice_favorites nf ON n.id = nf.notice_id AND nf.user_id = ?
      LEFT JOIN departments d ON n.source_type = 'department' AND n.source_id = d.id
      LEFT JOIN organizations o ON n.source_type = 'organization' AND n.source_id = o.id
      LEFT JOIN notice_reads nr ON n.id = nr.notice_id AND nr.user_id = ?
    `;

    // 카테고리 필터
    if (category !== 'all') {
      query += ` WHERE n.category = '${category}'`;
    }

    // 정렬 조건 추가
    if (sortBy === 'deadline') {
      query += ` ORDER BY 
        CASE 
          WHEN n.deadline IS NULL THEN 1
          ELSE 0
        END,
        n.deadline ${sortOrder === 'asc' ? 'ASC' : 'DESC'},
        n.created_at DESC`;
    } else if (sortBy === 'favorited') {
      query += ` ORDER BY nf.created_at ${sortOrder === 'asc' ? 'ASC' : 'DESC'}`;
    } else {
      query += ` ORDER BY n.created_at ${sortOrder === 'asc' ? 'ASC' : 'DESC'}`;
    }

    const favorites = db.prepare(query).all(userId, userId);

    return NextResponse.json(favorites);
  } catch (error) {
    console.error('Get favorites error:', error);
    return NextResponse.json(
      { error: '즐겨찾기 목록을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

