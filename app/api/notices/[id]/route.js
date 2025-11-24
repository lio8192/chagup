import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
const { getDb } = require('@/lib/db');

export async function GET(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    const noticeId = params.id;
    const userId = session.user.id;

    const db = getDb();

    // 공고 상세 정보 가져오기
    const notice = db.prepare(`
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
        CASE 
          WHEN nf.id IS NOT NULL THEN 1
          ELSE 0
        END as is_favorite,
        u.name as author_name
      FROM notices n
      LEFT JOIN departments d ON n.source_type = 'department' AND n.source_id = d.id
      LEFT JOIN organizations o ON n.source_type = 'organization' AND n.source_id = o.id
      LEFT JOIN notice_reads nr ON n.id = nr.notice_id AND nr.user_id = ?
      LEFT JOIN notice_favorites nf ON n.id = nf.notice_id AND nf.user_id = ?
      LEFT JOIN users u ON n.author_id = u.id
      WHERE n.id = ?
    `).get(userId, userId, noticeId);

    if (!notice) {
      return NextResponse.json({ error: '공고를 찾을 수 없습니다.' }, { status: 404 });
    }

    // 대상 학과 목록 가져오기
    const departments = db.prepare(`
      SELECT d.id, d.name
      FROM notice_departments nd
      JOIN departments d ON nd.department_id = d.id
      WHERE nd.notice_id = ?
    `).all(noticeId);

    notice.departments = departments;

    return NextResponse.json(notice);
  } catch (error) {
    console.error('Get notice error:', error);
    return NextResponse.json(
      { error: '공고를 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

