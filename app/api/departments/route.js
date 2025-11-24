import { NextResponse } from 'next/server';
const { getDb } = require('@/lib/db');

export async function GET() {
  try {
    const db = getDb();
    const departments = db.prepare('SELECT * FROM departments ORDER BY name').all();
    
    return NextResponse.json(departments);
  } catch (error) {
    console.error('Get departments error:', error);
    return NextResponse.json(
      { error: '학과 목록을 불러오는 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

