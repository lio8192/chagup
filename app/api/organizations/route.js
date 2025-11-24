import { NextResponse } from 'next/server';
const { getDb } = require('@/lib/db');

export async function GET() {
  try {
    const db = getDb();
    const organizations = db.prepare('SELECT * FROM organizations ORDER BY name').all();
    
    return NextResponse.json(organizations);
  } catch (error) {
    console.error('Get organizations error:', error);
    return NextResponse.json(
      { error: '조직 목록을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

