import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
const { getDb } = require('@/lib/db');

// 크롤링 수정
export async function PUT(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    // 관리자만 수정 가능
    if (session.user.role !== 'admin') {
      return NextResponse.json({ error: '관리자만 접근할 수 있습니다.' }, { status: 403 });
    }

    const crawlerId = params.id;
    const { name, url, description, targetType, targetId, isActive, cronSchedule } = await request.json();

    if (!name || !url || !targetType || !targetId) {
      return NextResponse.json(
        { error: '필수 필드를 입력해주세요.' },
        { status: 400 }
      );
    }

    const db = getDb();
    const result = db.prepare(`
      UPDATE crawlers 
      SET name = ?, url = ?, description = ?, target_type = ?, target_id = ?, 
          is_active = ?, cron_schedule = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      name, 
      url, 
      description || null, 
      targetType, 
      targetId, 
      isActive ? 1 : 0, 
      cronSchedule || null,
      crawlerId
    );

    if (result.changes === 0) {
      return NextResponse.json(
        { error: '크롤링을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: '크롤링이 수정되었습니다.' });
  } catch (error) {
    console.error('Update crawler error:', error);
    return NextResponse.json(
      { error: '크롤링 수정 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// 크롤링 삭제
export async function DELETE(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    // 관리자만 삭제 가능
    if (session.user.role !== 'admin') {
      return NextResponse.json({ error: '관리자만 접근할 수 있습니다.' }, { status: 403 });
    }

    const crawlerId = params.id;
    const db = getDb();

    const result = db.prepare('DELETE FROM crawlers WHERE id = ?').run(crawlerId);

    if (result.changes === 0) {
      return NextResponse.json(
        { error: '크롤링을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: '크롤링이 삭제되었습니다.' });
  } catch (error) {
    console.error('Delete crawler error:', error);
    return NextResponse.json(
      { error: '크롤링 삭제 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

// 크롤링 토글 (활성/비활성)
export async function PATCH(request, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
    }

    // 관리자만 토글 가능
    if (session.user.role !== 'admin') {
      return NextResponse.json({ error: '관리자만 접근할 수 있습니다.' }, { status: 403 });
    }

    const crawlerId = params.id;
    const db = getDb();

    // 현재 상태 가져오기
    const crawler = db.prepare('SELECT is_active FROM crawlers WHERE id = ?').get(crawlerId);
    
    if (!crawler) {
      return NextResponse.json(
        { error: '크롤링을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    // 상태 토글
    const newStatus = crawler.is_active === 1 ? 0 : 1;
    db.prepare('UPDATE crawlers SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(newStatus, crawlerId);

    return NextResponse.json({ 
      message: `크롤링이 ${newStatus === 1 ? '활성화' : '비활성화'}되었습니다.`,
      isActive: newStatus === 1
    });
  } catch (error) {
    console.error('Toggle crawler error:', error);
    return NextResponse.json(
      { error: '크롤링 상태 변경 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

