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
    const showRead = searchParams.get('showRead') === 'true';
    const sortBy = searchParams.get('sortBy') || 'deadline'; // 'deadline' or 'created'
    const sortOrder = searchParams.get('sortOrder') || 'asc'; // 'asc' or 'desc'
    const category = searchParams.get('category') || 'all'; // '장학', '취업', '학사', '행사', '기타', 'all'
    const userId = session.user.id;
    const departmentId = session.user.departmentId;

    const db = getDb();

    // 사용자가 구독한 조직 ID 가져오기
    const subscriptions = db.prepare(`
      SELECT organization_id FROM user_subscriptions WHERE user_id = ?
    `).all(userId);
    const subscribedOrgIds = subscriptions.map(s => s.organization_id);

    // 사용자 학과와 연관된 조직 ID 가져오기
    const mappedOrgs = db.prepare(`
      SELECT organization_id FROM organization_department_mapping WHERE department_id = ?
    `).all(departmentId);
    const mappedOrgIds = mappedOrgs.map(m => m.organization_id);

    // 모든 관련 조직 ID 합치기
    const allOrgIds = [...new Set([...subscribedOrgIds, ...mappedOrgIds])];

    // 공고 가져오기 쿼리 작성 (사용자 학과에 맞는 공고)
    let query = `
      SELECT DISTINCT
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
        END as is_favorite
      FROM notices n
      INNER JOIN notice_departments nd ON n.id = nd.notice_id
      LEFT JOIN departments d ON n.source_type = 'department' AND n.source_id = d.id
      LEFT JOIN organizations o ON n.source_type = 'organization' AND n.source_id = o.id
      LEFT JOIN notice_reads nr ON n.id = nr.notice_id AND nr.user_id = ?
      LEFT JOIN notice_favorites nf ON n.id = nf.notice_id AND nf.user_id = ?
      WHERE nd.department_id = ?
    `;

    if (!showRead) {
      query += ` AND nr.id IS NULL`;
    }

    // 카테고리 필터
    if (category !== 'all') {
      query += ` AND n.category = '${category}'`;
    }

    // 정렬 조건 추가
    if (sortBy === 'deadline') {
      // 마감일 순 정렬
      query += ` ORDER BY 
        CASE 
          WHEN n.deadline IS NULL THEN 1
          ELSE 0
        END,
        n.deadline ${sortOrder === 'asc' ? 'ASC' : 'DESC'},
        n.created_at DESC`;
    } else {
      // 등록일 순 정렬
      query += ` ORDER BY n.created_at ${sortOrder === 'asc' ? 'ASC' : 'DESC'}`;
    }

    const notices = db.prepare(query).all(userId, userId, departmentId);

    return NextResponse.json(notices);
  } catch (error) {
    console.error('Get notices error:', error);
    return NextResponse.json(
      { error: '공고를 불러오는 중 오류가 발생했습니다.' },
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

    // 관리자만 공고 등록 가능
    if (session.user.role !== 'admin') {
      return NextResponse.json({ error: '관리자만 공고를 등록할 수 있습니다.' }, { status: 403 });
    }

    const { title, content, category, deadline, sourceType, sourceId, departmentIds } = await request.json();

    if (!title || !content || !category || !sourceType || !sourceId || !departmentIds || departmentIds.length === 0) {
      return NextResponse.json(
        { error: '필수 필드를 입력해주세요.' },
        { status: 400 }
      );
    }

    const db = getDb();
    
    // 공고 등록
    const result = db.prepare(`
      INSERT INTO notices (title, content, category, deadline, source_type, source_id, author_id) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(title, content, category, deadline || null, sourceType, sourceId, session.user.id);

    const noticeId = result.lastInsertRowid;

    // 대상 학과 등록
    const insertDept = db.prepare('INSERT INTO notice_departments (notice_id, department_id) VALUES (?, ?)');
    for (const deptId of departmentIds) {
      insertDept.run(noticeId, deptId);
    }

    return NextResponse.json(
      { 
        message: '공고가 등록되었습니다.',
        noticeId 
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create notice error:', error);
    return NextResponse.json(
      { error: '공고 등록 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

