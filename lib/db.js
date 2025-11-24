const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

let db = null;

function getDb() {
  if (!db) {
    const dbPath = path.join(process.cwd(), 'chagup.db');
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    initDb();
  }
  return db;
}

function initDb() {
  // 학과 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 사업단/부서/부처 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS organizations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL, -- 'division', 'department', 'bureau'
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 조직-학과 매핑 테이블 (사업단 등이 어떤 학과와 연관되는지)
  db.exec(`
    CREATE TABLE IF NOT EXISTS organization_department_mapping (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      organization_id INTEGER NOT NULL,
      department_id INTEGER NOT NULL,
      FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
      UNIQUE(organization_id, department_id)
    )
  `);

  // 사용자 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      department_id INTEGER NOT NULL,
      role TEXT NOT NULL DEFAULT 'user', -- 'user' or 'admin'
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
    )
  `);

  // 사용자 구독 테이블 (추가 구독한 사업단 등)
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      organization_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
      UNIQUE(user_id, organization_id)
    )
  `);

  // 공고 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS notices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      category TEXT NOT NULL, -- '장학', '취업', '학사', '행사', '기타' 등
      deadline DATE,
      source_type TEXT NOT NULL, -- 'department' or 'organization'
      source_id INTEGER NOT NULL, -- department_id or organization_id
      author_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE SET NULL
    )
  `);

  // 공고-학과 매핑 테이블 (다대다 관계)
  db.exec(`
    CREATE TABLE IF NOT EXISTS notice_departments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      notice_id INTEGER NOT NULL,
      department_id INTEGER NOT NULL,
      FOREIGN KEY (notice_id) REFERENCES notices(id) ON DELETE CASCADE,
      FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE,
      UNIQUE(notice_id, department_id)
    )
  `);

  // 읽음 표시 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS notice_reads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      notice_id INTEGER NOT NULL,
      read_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (notice_id) REFERENCES notices(id) ON DELETE CASCADE,
      UNIQUE(user_id, notice_id)
    )
  `);

  // 즐겨찾기 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS notice_favorites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      notice_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (notice_id) REFERENCES notices(id) ON DELETE CASCADE,
      UNIQUE(user_id, notice_id)
    )
  `);

  // 크롤링 설정 테이블
  db.exec(`
    CREATE TABLE IF NOT EXISTS crawlers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      url TEXT NOT NULL,
      description TEXT,
      target_type TEXT NOT NULL, -- 'department' or 'organization'
      target_id INTEGER NOT NULL, -- department_id or organization_id
      is_active INTEGER DEFAULT 1, -- 0: 비활성, 1: 활성
      cron_schedule TEXT, -- 크롤링 주기 (예: '0 9 * * *')
      last_crawled_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 인덱스 생성
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_notices_source ON notices(source_type, source_id);
    CREATE INDEX IF NOT EXISTS idx_notices_deadline ON notices(deadline);
    CREATE INDEX IF NOT EXISTS idx_notices_category ON notices(category);
    CREATE INDEX IF NOT EXISTS idx_notice_departments_notice ON notice_departments(notice_id);
    CREATE INDEX IF NOT EXISTS idx_notice_departments_dept ON notice_departments(department_id);
    CREATE INDEX IF NOT EXISTS idx_notice_reads_user ON notice_reads(user_id);
    CREATE INDEX IF NOT EXISTS idx_notice_favorites_user ON notice_favorites(user_id);
    CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user ON user_subscriptions(user_id);
    CREATE INDEX IF NOT EXISTS idx_crawlers_active ON crawlers(is_active);
  `);

  // 샘플 데이터 추가
  initSampleData();
}

function initSampleData() {
  const checkDepts = db.prepare('SELECT COUNT(*) as count FROM departments').get();
  if (checkDepts.count === 0) {
    // 샘플 학과 추가
    const insertDept = db.prepare('INSERT INTO departments (name, description) VALUES (?, ?)');
    insertDept.run('컴퓨터공학과', '컴퓨터 과학 및 공학 전공');
    insertDept.run('전자공학과', '전자 및 통신 공학 전공');
    insertDept.run('기계공학과', '기계 설계 및 제조 전공');
    insertDept.run('경영학과', '경영 및 비즈니스 전공');
    insertDept.run('영어영문학과', '영어 및 문학 전공');

    // 샘플 조직 추가
    const insertOrg = db.prepare('INSERT INTO organizations (name, type, description) VALUES (?, ?, ?)');
    insertOrg.run('산학협력단', 'division', '산학협력 관련 사업');
    insertOrg.run('국제교류처', 'department', '국제 교류 및 협력');
    insertOrg.run('학생지원처', 'department', '학생 복지 및 지원');
    insertOrg.run('AI융합사업단', 'division', 'AI 관련 융합 사업');
    insertOrg.run('창업지원센터', 'bureau', '창업 지원 및 육성');

    // 조직-학과 매핑 (AI융합사업단은 컴퓨터공학과, 전자공학과와 연관)
    const insertMapping = db.prepare('INSERT INTO organization_department_mapping (organization_id, department_id) VALUES (?, ?)');
    insertMapping.run(4, 1); // AI융합사업단 - 컴퓨터공학과
    insertMapping.run(4, 2); // AI융합사업단 - 전자공학과
    insertMapping.run(5, 1); // 창업지원센터 - 컴퓨터공학과
    insertMapping.run(5, 4); // 창업지원센터 - 경영학과

    // 샘플 사용자 추가 (비밀번호: password123)
    const hashedPassword = bcrypt.hashSync('password123', 10);
    const insertUser = db.prepare('INSERT INTO users (email, password, name, department_id, role) VALUES (?, ?, ?, ?, ?)');
    insertUser.run('admin@school.ac.kr', hashedPassword, '관리자', 1, 'admin');
    insertUser.run('student1@school.ac.kr', hashedPassword, '김학생', 1, 'user');
    insertUser.run('student2@school.ac.kr', hashedPassword, '이학생', 2, 'user');

    // 샘플 공고 추가
    const insertNotice = db.prepare(`
      INSERT INTO notices (title, content, category, deadline, source_type, source_id, author_id) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    const insertNoticeDept = db.prepare('INSERT INTO notice_departments (notice_id, department_id) VALUES (?, ?)');
    
    const today = new Date();
    const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
    const nextMonth = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
    
    // 공고 1: 수강신청 (학사, 전체 학과 대상)
    const notice1 = insertNotice.run(
      '2024학년도 1학기 수강신청 안내',
      '2024학년도 1학기 수강신청 일정을 안내드립니다. 자세한 내용은 본문을 확인해주세요.',
      '학사',
      nextWeek.toISOString().split('T')[0],
      'department',
      1,
      1
    );
    insertNoticeDept.run(notice1.lastInsertRowid, 1); // 컴퓨터공학과
    insertNoticeDept.run(notice1.lastInsertRowid, 2); // 전자공학과
    insertNoticeDept.run(notice1.lastInsertRowid, 3); // 기계공학과
    
    // 공고 2: 캡스톤 디자인 (학사, 공학 계열만)
    const notice2 = insertNotice.run(
      '캡스톤 디자인 프로젝트 참가자 모집',
      '2024년 캡스톤 디자인 프로젝트에 참가할 학생을 모집합니다.',
      '학사',
      nextMonth.toISOString().split('T')[0],
      'department',
      1,
      1
    );
    insertNoticeDept.run(notice2.lastInsertRowid, 1); // 컴퓨터공학과
    insertNoticeDept.run(notice2.lastInsertRowid, 2); // 전자공학과
    
    // 공고 3: AI 경진대회 (행사, 관련 학과)
    const notice3 = insertNotice.run(
      'AI 경진대회 개최 안내',
      'AI융합사업단에서 주최하는 AI 경진대회를 개최합니다. 많은 참여 바랍니다.',
      '행사',
      nextMonth.toISOString().split('T')[0],
      'organization',
      4,
      1
    );
    insertNoticeDept.run(notice3.lastInsertRowid, 1); // 컴퓨터공학과
    insertNoticeDept.run(notice3.lastInsertRowid, 2); // 전자공학과
    
    // 공고 4: 창업 경진대회 (취업, 전체 학과)
    const notice4 = insertNotice.run(
      '창업 아이디어 경진대회',
      '창업지원센터에서 창업 아이디어 경진대회를 개최합니다.',
      '취업',
      nextWeek.toISOString().split('T')[0],
      'organization',
      5,
      1
    );
    insertNoticeDept.run(notice4.lastInsertRowid, 1); // 컴퓨터공학과
    insertNoticeDept.run(notice4.lastInsertRowid, 4); // 경영학과
    
    // 공고 5: 국제교류 (기타, 전체 학과)
    const notice5 = insertNotice.run(
      '국제교류 프로그램 신청 안내',
      '2024년 하계 국제교류 프로그램 신청을 받습니다.',
      '기타',
      nextWeek.toISOString().split('T')[0],
      'organization',
      2,
      1
    );
    insertNoticeDept.run(notice5.lastInsertRowid, 1);
    insertNoticeDept.run(notice5.lastInsertRowid, 2);
    insertNoticeDept.run(notice5.lastInsertRowid, 3);
    insertNoticeDept.run(notice5.lastInsertRowid, 4);
    insertNoticeDept.run(notice5.lastInsertRowid, 5);
    
    // 공고 6: 장학금 (장학, 전체 학과)
    const notice6 = insertNotice.run(
      '2024년 2학기 국가장학금 신청 안내',
      '2024년 2학기 국가장학금 신청 기간을 안내드립니다. 기한 내 신청 바랍니다.',
      '장학',
      nextMonth.toISOString().split('T')[0],
      'organization',
      3,
      1
    );
    insertNoticeDept.run(notice6.lastInsertRowid, 1);
    insertNoticeDept.run(notice6.lastInsertRowid, 2);
    insertNoticeDept.run(notice6.lastInsertRowid, 3);
    insertNoticeDept.run(notice6.lastInsertRowid, 4);
    insertNoticeDept.run(notice6.lastInsertRowid, 5);

    // 샘플 크롤링 설정 추가
    const insertCrawler = db.prepare(`
      INSERT INTO crawlers (name, url, description, target_type, target_id, is_active, cron_schedule) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    
    insertCrawler.run(
      '컴퓨터공학과 공지사항',
      'https://cs.school.ac.kr/notices',
      '컴퓨터공학과 홈페이지 공지사항 크롤링',
      'department',
      1,
      1,
      '0 9 * * *'
    );
    
    insertCrawler.run(
      'AI융합사업단 소식',
      'https://ai.school.ac.kr/news',
      'AI융합사업단 홈페이지 소식 크롤링',
      'organization',
      4,
      1,
      '0 10 * * *'
    );
    
    insertCrawler.run(
      '산학협력단 공고',
      'https://industry.school.ac.kr/announcements',
      '산학협력단 공고 크롤링',
      'organization',
      1,
      0,
      '0 11 * * *'
    );
  }
}

module.exports = { getDb };

