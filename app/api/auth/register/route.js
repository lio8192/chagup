import { NextResponse } from 'next/server';
const bcrypt = require('bcryptjs');
const { getDb } = require('@/lib/db');

export async function POST(request) {
  try {
    const { email, password, name, departmentId } = await request.json();

    if (!email || !password || !name || !departmentId) {
      return NextResponse.json(
        { error: '모든 필드를 입력해주세요.' },
        { status: 400 }
      );
    }

    const db = getDb();

    // 이메일 중복 체크
    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return NextResponse.json(
        { error: '이미 존재하는 이메일입니다.' },
        { status: 400 }
      );
    }

    // 비밀번호 해시화
    const hashedPassword = bcrypt.hashSync(password, 10);

    // 사용자 생성
    const result = db.prepare(`
      INSERT INTO users (email, password, name, department_id) 
      VALUES (?, ?, ?, ?)
    `).run(email, hashedPassword, name, departmentId);

    return NextResponse.json(
      { 
        message: '회원가입이 완료되었습니다.',
        userId: result.lastInsertRowid 
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json(
      { error: '회원가입 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

