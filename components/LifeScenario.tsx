import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Brain, GraduationCap, Heart, RotateCcw, Shield, Sparkles, Wallet, Users, Crown } from 'lucide-react';
import DiamondLogo from './DiamondLogo';
import { adultChapters, adultChoices, adultStory, emptyProfile, type LifeProfile, type LifeDecision } from './lifeAdult';

type Area = '양천구' | '구로구' | '강서구';
type Stats = { cash: number; money: number; health: number; friends: number; nerve: number; wisdom: number; luck: number; leadership: number; intelligence: number };
type Choice = { alternative?: string; update?: LifeDecision['update']; milestone?: string; title: string; line: string; delta: Partial<Stats>; occupation?: string; university?: string; major?: string; retake?: boolean; chain?: string; highSchool?: string; militaryBranch?: '육군' | '공군' | '해군' | '해병대'; katusa?: boolean };
type Chapter = { age: number; title: string; tag: string; story: string; choices: Choice[] };
type SavedRun = { id: string; user_id?: string; player_name: string; birth_year: number; area: Area; occupation: string; middleSchool?: string; highSchool?: string; university?: string; major?: string; csat_score?: number; ending: string; stats: Stats; scenes: string[]; choices: string[]; created_at: string };

const schools = {
  양천구: { elementary: ['목동초등학교', '신목초등학교', '양화초등학교'], middle: ['목운중학교', '신목중학교', '목일중학교'], high: ['양정고등학교', '목동고등학교', '강서고등학교'] },
  구로구: { elementary: ['구로초등학교', '고척초등학교', '신도림초등학교'], middle: ['구로중학교', '고척중학교', '신도림중학교'], high: ['구로고등학교', '신도림고등학교', '오류고등학교'] },
  강서구: { elementary: ['등촌초등학교', '가양초등학교', '우장초등학교'], middle: ['등명중학교', '등촌중학교', '화곡중학교'], high: ['등촌고등학교', '화곡고등학교', '명덕고등학교'] },
};

const chapters: Chapter[] = [
  { age: 8, title: '첫 등교, 첫 눈치', tag: '초등학교 입학', story: '새 책가방은 빳빳하고, 급식 줄은 생각보다 길다. 쉬는 시간 10분 안에 친구도 사귀고 운동장도 한 바퀴 돌 수 있을까?', choices: [
    { title: '먼저 인사하고 공 차기', line: '“너 축구 잘해?” 그 말 한마디로 반 친구 셋이 생겼다.', delta: { friends: 2, health: 1 } },
    { title: '준비물을 빌려주고 친해지기', line: '풀을 빌려줬더니 다음 날 색종이 한 뭉치가 돌아왔다.', delta: { friends: 1, nerve: 1 } },
    { title: '급식 메뉴를 외워 인기 얻기', line: '오늘의 돈가스 정보를 가장 먼저 전하는 급식 레이더가 됐다.', delta: { nerve: 2, friends: 1, intelligence: 1 } },
  ] },
  { age: 14, title: '중학생의 자존심', tag: '중학교 졸업', story: '키는 크는 것 같은데 교복 바지는 그대로다. 시험 기간에 친구가 PC방 단체전을 제안했다. 우정과 내일의 나, 둘 다 챙길 방법은?', choices: [
    { title: '한 판만 하고 같이 귀가', line: '한 판이 세 판이 됐지만, 집에 가는 길에 수학 공식을 서로 물었다.', delta: { friends: 2, health: -1 } },
    { title: '도서관에서 공부하고 간식 쏘기', line: '성적표는 무난했고, 친구들은 네 간식 취향을 완벽히 알게 됐다.', delta: { cash: -1, nerve: 2, friends: 1, intelligence: 3 } },
    { title: '학예회 무대 준비에 올인', line: '실수로 박자를 놓쳤지만 박수는 제일 크게 받았다.', delta: { health: 1, nerve: 2, friends: 1 } },
  ] },
  { age: 17, title: '고3, 시간은 상대평가', tag: '고등학교 졸업', story: '모의고사 성적표가 나왔다. 담임은 현실적인 선택을 권하고, 친구는 “일단 원서는 질러보자”고 한다.', choices: [
    { title: '정시까지 정공법으로 간다', line: '계획표를 세웠다. 첫날부터 색깔 펜을 고르는 데 한 시간이 들었다.', delta: { nerve: 2, health: -1, intelligence: 3 } },
    { title: '내가 좋아하는 분야를 찾아본다', line: '관심 학과를 찾았고, 진로 설명회에서 질문을 세 개나 했다.', delta: { nerve: 2, friends: 1, intelligence: 2 } },
    { title: '친구들과 서로 면접 연습', line: '“자기소개 해보세요”를 백 번 들은 뒤, 친구 이름을 자기소개에 넣을 뻔했다.', delta: { friends: 2, nerve: 1, intelligence: 1 } },
  ] },
  { age: 20, title: '수능 성적표가 도착했다', tag: '대학 진학 결정', story: '고3의 마지막 시험이 끝나고 성적표가 나왔다. 정시 합격에 도전할지, 학생부 전형으로 먼저 들어갈지, 한 번 더 준비할지 결정해야 한다.', choices: [
    { title: '중앙대에서 전공과 동아리 둘 다', line: '수업 끝나면 동아리방. 집에 가는 막차 시간도 외웠다.', delta: { friends: 2, health: -1, nerve: 1 } },
    { title: '숭실대에서 실속 있게 학점 관리', line: '공강을 잘 쓰는 법을 익혔다. 카페 사장님도 이제 너를 안다.', delta: { cash: 1, nerve: 2 } },
    { title: '홍익대에서 하고 싶은 것에 몰입', line: '과제와 전시, 공연을 오가다 보니 새벽이 낮처럼 익숙해졌다.', delta: { friends: 1, health: -1, nerve: 2 } },
  ] },
  { age: 22, title: '입영을 앞둔 선택', tag: '군 복무', story: '입영을 앞두고 복무할 군을 선택한다.', choices: [] },
  { age: 25, title: '첫 월급, 첫 회식', tag: '첫 직장', story: '통장에 첫 월급이 찍혔다. 기쁨도 잠시, 월세와 교통비가 빠져나가며 숫자가 빠르게 작아진다.', choices: [
    { title: '월급날 자동 저축부터', line: '저축은 성공. 월말엔 냉장고 속 소스 조합의 달인이 됐다.', delta: { cash: 3, health: -1, nerve: 1 } },
    { title: '동료들 밥 한 번 크게 사기', line: '“다음엔 우리가 살게.” 그 말이 예상보다 오래 기억에 남았다.', delta: { cash: -2, friends: 3 } },
    { title: '퇴근 후 내 기술에 투자하기', line: '강의는 결제했고, 첫 주말은 로그인 비밀번호 찾다가 끝났다.', delta: { cash: -1, nerve: 3 } },
  ] },
  { age: 30, title: '서른의 갈림길', tag: '인생 리셋 버튼?', story: '일과 생활이 익숙해진 어느 날, 예전에 하고 싶었던 일을 다시 보게 됐다. 안정과 설렘 사이에서 골라야 한다.', choices: [
    { title: '작게 시작해서 꾸준히 해보기', line: '퇴근 후 한 시간. 생각보다 오래 가는 습관이 됐다.', delta: { health: 1, nerve: 3, cash: -1 } },
    { title: '가까운 사람과 먼저 상의하기', line: '혼자 끙끙대던 고민이 대화 한 번으로 계획이 됐다.', delta: { friends: 3, nerve: 1 } },
    { title: '일단 여행부터 예약하기', line: '돌아오면 생각하자고 했다. 돌아온 뒤에도 기분은 조금 가벼웠다.', delta: { cash: -2, health: 2, friends: 1 } },
  ] },
  { age: 36, title: '2026년, 바보이반 합류', tag: '바보이반', story: '어릴 적부터 이어진 이야기가 여기까지 왔다. 단체방은 시끌시끌하고, 모임 날짜는 늘 투표로 정한다. 올해 어떤 멤버로 기억될까?', choices: [
    { title: '모임을 먼저 제안하는 추진위원', line: '장소 예약부터 사진 공유까지 착착. 단체방 공지 담당이 되었다.', delta: { friends: 3, nerve: 2, cash: -1 } },
    { title: '조용히 챙기는 의리 담당', line: '늦게 온 친구 자리도 챙겼다. 아무도 말 안 했지만 다들 알았다.', delta: { friends: 3, health: 1 } },
    { title: '게임과 투표에 진심인 전략가', line: '모든 게임 순위표에 이름을 올렸다. 회의 안건에도 점수판을 만들 뻔했다.', delta: { nerve: 3, friends: 1 } },
  ] },
];

const storyVariants: Array<Array<{ title: string; story: string }>> = [
  [
    { title: '첫 등교, 내 자리는 어디?', story: '새 책가방은 빳빳하고 교실은 왠지 넓다. 짝꿍의 이름을 외우기도 전에 쉬는 시간이 시작됐다.' },
    { title: '급식표를 먼저 읽은 아이', story: '오늘 급식은 돈가스. 아직 친구 이름은 잘 모르지만 이 정보라면 반 전체와 친해질 수 있을 것 같다.' },
    { title: '운동장 대표 선발전', story: '공 하나가 운동장 한가운데 굴러온다. 누군가 “같이 할래?”라고 묻는다. 오늘의 첫 팀이 만들어질 순간이다.' },
  ],
  [
    { title: '중학생의 자존심', story: '시험 기간인데 친구가 PC방 단체전을 제안했다. 우정과 내일의 나, 둘 다 챙길 방법은?' },
    { title: '수행평가 대작전', story: '조별 과제 발표가 내일이다. 단체방에는 “누가 뭐 맡았지?”라는 메시지가 세 번 올라왔다.' },
    { title: '체육대회 에이스 논쟁', story: '반 대항전 명단에 이름이 올라갔다. 달리기는 평범하지만 응원 구호만큼은 자신 있다.' },
  ],
  [
    { title: '고3, 시간은 상대평가', story: '모의고사 성적표가 나왔다. 담임은 현실적인 선택을 권하고, 친구는 “일단 원서는 질러보자”고 한다.' },
    { title: '수능 D-100', story: '책상 달력에 수능까지 남은 날짜가 적혀 있다. 계획표는 완벽하고 아직 첫 줄만 체크되어 있다.' },
    { title: '진로 상담의 날', story: '상담 선생님이 “정말 좋아하는 게 뭐니?”라고 묻는다. 순간 머릿속에 급식 메뉴가 먼저 떠올랐다.' },
  ],
  [
    { title: '성적표를 열어보는 순간', story: '수능 성적표가 공개됐다. 숫자를 한 번 보고, 새로고침하고, 다시 한 번 봤다.' },
    { title: '수시 발표가 먼저 왔다', story: '친구들과 휴대폰을 들여다보던 순간 합격 알림이 떴다. 정시 원서는 아직 저장 상태다.' },
    { title: '정시 원서 접수 마지막 날', story: '원서 접수 마감이 다가온다. 점수와 전공, 통학 시간까지 한 화면에서 고민 중이다.' },
  ],
  [
    { title: '입영 통지서가 도착했다', story: '친구 단체방이 갑자기 진지해졌다. “다녀오면 같이 여행 가자.” 복학하는 미래의 나에게 한마디를 남긴다면?' },
    { title: '훈련소 첫날 밤', story: '낯선 생활관에서 불이 꺼졌다. 집 생각도 나지만, 옆자리 동기도 같은 표정이라 조금 안심된다.' },
    { title: '전역이 보이기 시작했다', story: '달력에 전역일까지 표시했다. 시간이 천천히 가는 날엔 달력 앱도 괜히 새로고침하게 된다.' },
  ],
  [
    { title: '첫 월급, 첫 회식', story: '통장에 첫 월급이 찍혔다. 기쁨도 잠시, 월세와 교통비가 빠져나가며 숫자가 빠르게 작아진다.' },
    { title: '첫 출근, 사원증이 어색해', story: '사원증 사진은 생각보다 진지하게 나왔다. 엘리베이터에서 만난 사람마다 먼저 인사해야 할지 고민이다.' },
    { title: '이직 제안이 왔다', story: '새로운 기회와 익숙한 동료들 사이에서 고민한다. 커리어도 중요하고 점심 메뉴도 중요하다.' },
  ],
  [
    { title: '서른의 갈림길', story: '일과 생활이 익숙해진 어느 날, 예전에 하고 싶었던 일을 다시 보게 됐다. 안정과 설렘 사이에서 골라야 한다.' },
    { title: '갑자기 생긴 긴 휴가', story: '미뤄 둔 계획을 실행할 기회가 생겼다. 달력은 비어 있고 하고 싶은 일은 이상하게 많다.' },
    { title: '새로운 취미의 시작', story: '친구가 “이번엔 진짜 오래 할 취미를 찾자”고 한다. 장비부터 살지, 일단 체험부터 할지 선택해야 한다.' },
  ],
  [
    { title: '2026년, 바보이반 합류', story: '단체방은 시끌시끌하고 모임 날짜는 투표로 정한다. 올해 어떤 멤버로 기억될까?' },
    { title: '정모 장소 선정 회의', story: '모두가 좋은 장소를 알고 있지만 아무도 예약하고 싶어 하진 않는다. 누군가 총대를 멜 시간이다.' },
    { title: '단체 사진 찍는 날', story: '사진사는 “조금만 더 붙어 주세요”라고 말한다. 다들 붙었는데 한 명은 꼭 눈을 감는다.' },
  ],
];

const occupations = [
  '소프트웨어 개발자', '초등학교 교사', '간호사', '소방관', '공무원', 'UX 디자이너', '셰프', '창업가', '회계사', '경찰관',
  '스포츠 트레이너', '영상 제작자', '엔지니어', '마케터', '데이터 분석가', '건축가', '변호사', '사회복지사', '약사', '수의사',
  '작가', '웹툰 작가', '사진작가', '뮤지션', '배우', '게임 기획자', '게임 개발자', '앱 기획자', '제품 디자이너', '일러스트레이터',
  '재무 상담사', '세무사', '인사 담당자', '기자', '방송 PD', '유튜버', '통역사', '요리 연구가', '바리스타', '호텔리어',
  '항공 승무원', '조종사', '연구원', '환경 운동가', '도시 계획가', '물리치료사', '치과의사', '대학교수', '프로게이머', '바보이반 모임 기획자',
];

const universities = [
  '서울대학교', '연세대학교', '고려대학교', '서강대학교', '한양대학교', '성균관대학교 서울캠퍼스', '중앙대학교', '경희대학교 서울캠퍼스', '한국외국어대학교 서울캠퍼스',
  '서울시립대학교', '건국대학교', '동국대학교', '홍익대학교', '국민대학교', '숭실대학교', '세종대학교', '광운대학교', '명지대학교 인문캠퍼스',
  '상명대학교 서울캠퍼스', '서울과학기술대학교', '삼육대학교', '서경대학교', '한성대학교', '서울교육대학교', '한국체육대학교', '추계예술대학교', '성공회대학교',
  '서울한영대학교', '한국성서대학교', '감리교신학대학교', '장로회신학대학교', '총신대학교', '강서대학교', '한국예술종합학교',
  '아주대학교', '경기대학교 수원캠퍼스', '단국대학교 죽전캠퍼스', '한양대학교 ERICA', '성균관대학교 자연과학캠퍼스',
  '경희대학교 국제캠퍼스', '한국외국어대학교 글로벌캠퍼스', '가천대학교', '수원대학교', '용인대학교', '강남대학교', '협성대학교',
  '평택대학교', '대진대학교', '신한대학교', '을지대학교', '차의과학대학교', '한국공학대학교', '한경국립대학교', '한국항공대학교',
  '가톨릭대학교', '서울신학대학교', '안양대학교', '성결대학교', '한세대학교', '루터대학교', '동양대학교 북서울캠퍼스', '경동대학교 메트로폴캠퍼스',
  '인천대학교', '인하대학교', '인천가톨릭대학교', '경인교육대학교 인천캠퍼스', '청운대학교 인천캠퍼스', '인천재능대학교',
];

// 게임 안에서만 쓰는 대략적인 지원 난이도 구간입니다. 실제 입결은 전공과 전형에 따라 달라집니다.
const universityTier: Record<string, number> = Object.fromEntries([
  ...['서울대학교', '연세대학교', '고려대학교', '서강대학교', '성균관대학교 서울캠퍼스', '한양대학교'].map(name => [name, 5]),
  ...['중앙대학교', '경희대학교 서울캠퍼스', '한국외국어대학교 서울캠퍼스', '서울시립대학교', '건국대학교', '동국대학교', '홍익대학교', '서울과학기술대학교', '아주대학교', '인하대학교', '성균관대학교 자연과학캠퍼스', '한양대학교 ERICA', '경희대학교 국제캠퍼스'].map(name => [name, 4]),
  ...['국민대학교', '숭실대학교', '세종대학교', '명지대학교 인문캠퍼스', '상명대학교 서울캠퍼스', '서울교육대학교', '한국체육대학교', '단국대학교 죽전캠퍼스', '한국외국어대학교 글로벌캠퍼스', '가천대학교', '한국항공대학교', '한국공학대학교', '경기대학교 수원캠퍼스'].map(name => [name, 3]),
  ...['광운대학교', '인천대학교', '삼육대학교', '서경대학교', '한성대학교', '수원대학교', '용인대학교', '강남대학교', '을지대학교', '한경국립대학교', '가톨릭대학교', '안양대학교', '성결대학교', '한세대학교', '서울신학대학교', '추계예술대학교'].map(name => [name, 2]),
].map(([name, tier]) => [String(name), Number(tier)]));

function universityChoices(csatScore: number, includeRetake = true): Choice[] {
  // 공개된 최근 정시 결과를 참고한 넓은 게임 구간입니다. 대학별 반영 비율과 모집단위 차이는 별도 계산하지 않습니다.
  const target = csatScore >= 94 ? 5 : csatScore >= 88 ? 4 : csatScore >= 82 ? 3 : csatScore >= 75 ? 2 : 1;
  const lanes = [target, target, Math.max(1, target - 1), Math.max(1, target - 1), Math.max(1, target - 2)];
  const picked = new Set<string>();
  const makeSchoolChoice = (tier: number, index: number): Choice => {
    const pool = universities.filter(name => (universityTier[name] || 1) === tier && !picked.has(name));
    const fallback = universities.filter(name => !picked.has(name));
    const choices = pool.length ? pool : fallback;
    const name = choices[Math.floor(Math.random() * choices.length)];
    picked.add(name);
    const majors = majorOptionsFor(name, tier);
    const major = majors[Math.floor(Math.random() * majors.length)];
    return {
      title: `${name} ${major} 합격`,
      university: name,
      major,
      line: `${name} ${major}에 합격했다. 성적표와 원서 접수 화면을 번갈아 보던 며칠이 드디어 끝났다.`,
      delta: index === 0 ? { intelligence: 1, nerve: 1, luck: 1 } : index === 1 ? { intelligence: 1, wisdom: 1 } : { health: 1, wisdom: 1 },
    };
  };
  const choices = lanes.slice(0, includeRetake ? 3 : 5).map(makeSchoolChoice);
  if (!includeRetake) return choices;
  const susiTier = Math.max(1, target - 1);
  const susiPool = universities.filter(name => (universityTier[name] || 1) === susiTier && !picked.has(name));
  const susiSchool = (susiPool.length ? susiPool : universities.filter(name => !picked.has(name)))[Math.floor(Math.random() * (susiPool.length ? susiPool : universities.filter(name => !picked.has(name))).length)];
  picked.add(susiSchool);
  const susiMajorPool = majorOptionsFor(susiSchool, susiTier);
  const susiMajor = susiMajorPool[Math.floor(Math.random() * susiMajorPool.length)];
  choices.push({ title: `학생부 전형 합격 · ${susiSchool} ${susiMajor}`, university: susiSchool, major: susiMajor, line: '수시 합격 소식이 먼저 도착했다. 정시 원서는 저장만 해 두고 축하 약속부터 잡았다.', delta: { friends: 1, nerve: 1, luck: 1 } });
  choices.push({ title: '한 번 더 준비해서 재수하기', line: '올해 결과를 바탕으로 계획을 다시 세웠다. 내년 수능을 목표로 한 번 더 도전한다.', retake: true, delta: { intelligence: 2, health: -1, nerve: 1 } });
  choices.push({ title: '대학 대신 직업교육과 취업 준비', alternative: '직업교육', line: '현장 중심 교육을 선택해 실무 기술을 익히기 시작했다.', delta: { intelligence: 1, wisdom: 2, cash: 1 } });
  return choices;
}

function majorOptionsFor(university: string, tier: number): string[] {
  if (university.includes('교육')) return ['초등교육과', '교육학과', '국어교육과', '영어교육과'];
  if (university.includes('체육')) return ['체육학과', '스포츠과학과', '스포츠산업학과'];
  if (university.includes('예술')) return ['연극학과', '영화과', '시각디자인학과', '음악학과'];
  if (university.includes('신학') || university.includes('성서')) return ['신학과', '상담심리학과', '사회복지학과'];
  if (university.includes('외국어')) return ['영어학과', '중국어학과', '국제통상학과', '경영학과', '컴퓨터공학과'];
  if (university.includes('항공')) return ['항공우주공학과', '항공교통물류학과', '기계공학과', '경영학과'];
  if (university.includes('과학기술') || university.includes('한국공학') || university.includes('ERICA') || university.includes('자연과학캠퍼스')) return ['컴퓨터공학과', '전자전기공학과', '기계공학과', '산업공학과', '경영학과'];
  if (university.includes('차의과학') || university.includes('을지') || university.includes('가톨릭')) return ['간호학과', '보건행정학과', '생명과학과', '사회복지학과'];
  if (university === '인천대학교') return ['도시행정학과', '컴퓨터공학부', '전자공학과', '경영학부', '유아교육과'];
  if (tier >= 4) return ['경영학과', '컴퓨터공학과', '경제학과', '전자전기공학부', '심리학과'];
  if (tier === 3) return ['경영학과', '컴퓨터공학과', '행정학과', '사회복지학과', '미디어커뮤니케이션학과'];
  if (tier === 2) return ['경영학과', '컴퓨터소프트웨어학과', '사회복지학과', '행정학과', '미디어콘텐츠학과'];
  return ['경영학과', '사회복지학과', '컴퓨터소프트웨어학과', '유통물류학과', '미디어콘텐츠학과'];
}

const events: Chapter[] = [
  { age: 12, title: '운동장에서 발목을 다쳤다', tag: '돌발 이벤트', story: '체육 시간에 발목을 접질렀다. 며칠 쉬며 수업과 회복을 챙겨야 한다.', choices: [
    { title: '진료받고 충분히 쉬기', line: '회복에 집중하는 동안 공부 리듬이 잠시 느려졌다.', delta: { health: 1, intelligence: -1 } },
    { title: '무리하지 않고 빠진 수업 따라잡기', line: '친구에게 필기를 받아 수업을 따라갔다.', delta: { intelligence: 1, friends: 1 } },
    { title: '회복보다 활동을 서두르기', line: '통증이 오래가 집중하기 어려웠다.', delta: { health: -2, intelligence: -2 } },
  ] },
  { age: 18, title: '몸살로 며칠 쉬었다', tag: '돌발 이벤트', story: '시험을 앞두고 열이 나 수업을 쉬었다. 회복과 공부 일정을 다시 조정한다.', choices: [
    { title: '진료받고 회복부터 챙기기', line: '몸은 회복됐지만 놓친 진도는 다시 익혀야 했다.', delta: { health: 1, intelligence: -1 } },
    { title: '몸이 나아진 뒤 밀린 내용 복습하기', line: '천천히 진도를 따라잡았다.', delta: { intelligence: 1, health: 1 } },
    { title: '아픈 채로 무리해서 공부하기', line: '피로가 쌓여 집중력이 떨어졌다.', delta: { health: -2, intelligence: -2 } },
  ] },
  { age: 12, title: '비 오는 날의 우산 동맹', tag: '돌발 이벤트', story: '하교 직전 비가 쏟아졌다. 우산은 하나뿐이고 집 방향은 셋으로 갈린다.', choices: [{ title: '우산을 양보하고 같이 뛰기', line: '운동화는 젖었지만 친구와 웃으며 집에 도착했다.', delta: { friends: 2, health: -1, leadership: 1 } }, { title: '비 피할 곳과 귀가 순서를 정하기', line: '편의점 처마 밑에서 작전을 짰다. 이런 날엔 판단력이 빛난다.', delta: { wisdom: 2, nerve: 1 } }, { title: '근처에서 우산을 더 사 오기', line: '용돈은 줄었지만 우산 대여 시스템의 창시자로 불렸다.', delta: { cash: -1, friends: 1, leadership: 1 } }] },
  { age: 16, title: '축제 예산이 사라졌다', tag: '돌발 이벤트', story: '반 축제 준비비가 예상보다 빨리 바닥났다. 공연까지 사흘, 무대 장식은 아직 도화지 한 장이다.', choices: [{ title: '반 친구들과 재능을 모아 직접 만들기', line: '돈 대신 손이 많이 갔고, 무대는 오히려 더 기억에 남았다.', delta: { friends: 2, wisdom: 1, leadership: 1 } }, { title: '작은 후원과 중고 재료를 구하기', line: '발품을 팔아 필요한 걸 모았다. 협상력이 한 단계 올랐다.', delta: { nerve: 2, luck: 1 } }, { title: '규모를 줄이고 공연에 집중하기', line: '장식은 소박했지만 앙코르는 세 번 나왔다.', delta: { health: 1, nerve: 2, friends: 1 } }] },
  { age: 19, title: '버스에서 주운 지갑', tag: '뜻밖의 만남', story: '집에 가는 버스 좌석에서 지갑을 발견했다. 안에는 연락처와 공연 티켓이 함께 들어 있다.', choices: [{ title: '주인을 찾아 직접 돌려주기', line: '고맙다는 인사와 함께 공연 초대를 받았다.', delta: { friends: 2, luck: 1, leadership: 1 } }, { title: '기사님께 맡기고 연락처도 남기기', line: '깔끔하게 돌려줬고, 다음 날 주인의 감사 문자가 왔다.', delta: { wisdom: 2, friends: 1 } }, { title: '티켓을 보고 같은 공연을 예매하기', line: '우연히 같은 줄에 앉아 새로운 인연이 시작됐다.', delta: { cash: -1, luck: 2, nerve: 1 } }] },
  { age: 21, title: '갑자기 열린 교환 기회', tag: '돌발 이벤트', story: '한 학기 동안 다른 지역에서 공부할 기회가 생겼다. 낯선 곳의 생활비와 새 경험이 저울 위에 놓였다.', choices: [{ title: '익숙한 친구들과 계획을 세워 함께 지원', line: '서로 다른 전공 친구들과 팀이 되어 지원서를 냈다.', delta: { friends: 2, wisdom: 1 } }, { title: '혼자 낯선 곳으로 떠나기', line: '길을 헤매다 찾은 작은 식당이 단골집이 됐다.', delta: { nerve: 2, luck: 1, health: -1 } }, { title: '비용을 계산하고 장학금부터 찾기', line: '엑셀표가 완성된 날, 지원할 용기도 같이 생겼다.', delta: { cash: 1, wisdom: 2 } }] },
  { age: 24, title: '뜻밖의 이사 제안', tag: '갈림길 이벤트', story: '친구가 같이 살자고 제안했다. 출퇴근은 편해질 수도, 냉장고 반찬은 사라질 수도 있다.', choices: [{ title: '같이 살며 생활 규칙부터 정하기', line: '청소 당번표가 우정의 새로운 시험지가 됐다.', delta: { friends: 2, wisdom: 1, cash: 1 } }, { title: '혼자 살며 생활 리듬 지키기', line: '조용한 집에서 나만의 페이스를 만들었다.', delta: { health: 1, nerve: 1, cash: -1 } }, { title: '한 달 체험으로 먼저 살아보기', line: '계약 전 테스트 기간 덕분에 현실을 정확히 봤다.', delta: { wisdom: 2, luck: 1 } }] },
  { age: 28, title: '갑자기 온 무대 제안', tag: '뜻밖의 기회', story: '친구가 모임 장기자랑의 사회를 맡아 달라고 한다. 준비할 시간은 하루, 관객은 익숙한 얼굴들이다.', choices: [{ title: '대본을 짜서 모두가 빛나게 만들기', line: '무대는 친구들 덕분에 성공했고 네 진행은 전설이 됐다.', delta: { leadership: 2, friends: 1, wisdom: 1 } }, { title: '애드리브로 분위기 끌어올리기', line: '예정에 없던 코너까지 생겨 시간이 부족해졌다.', delta: { nerve: 2, luck: 1, leadership: 1 } }, { title: '뒤에서 음향과 순서를 챙기기', line: '티는 덜 났지만 무대가 막힘없이 흘러갔다.', delta: { wisdom: 2, leadership: 1 } }] },
  { age: 32, title: '동네에 생긴 작은 위기', tag: '돌발 이벤트', story: '모임 장소 예약이 취소되고 단체방에는 각자 다른 대안이 올라온다. 오늘 안에 하나를 정해야 한다.', choices: [{ title: '후보를 정리하고 투표 열기', line: '모두의 의견을 모아 납득할 장소를 골랐다.', delta: { leadership: 2, friends: 1, wisdom: 1 } }, { title: '직접 돌아보고 예약하기', line: '발품 끝에 다들 만족할 장소를 찾아냈다.', delta: { nerve: 1, luck: 2, leadership: 1 } }, { title: '집에서 할 수 있는 모임으로 전환', line: '음식과 게임을 나눠 맡아 뜻밖의 명장면을 만들었다.', delta: { friends: 2, cash: 1, wisdom: 1 } }] },
  { age: 17, title: '처음 시작한 연애', tag: '설레는 이벤트', story: '친구 모임에서 자주 마주치던 사람이 먼저 연락해 왔다. 답장을 쓰고 지우기를 반복하다가 약속 날짜가 정해졌다.', choices: [{ title: '서로 좋아하는 걸 같이 해보기', line: '처음엔 어색했지만 같이 걷고 웃으며 서로를 알아갔다.', delta: { friends: 2, nerve: 1, health: 1 } }, { title: '내 마음을 솔직하게 전하기', line: '잘 보이려 애쓰기보다 솔직한 대화가 오래 이어졌다.', delta: { nerve: 2, wisdom: 1 } }, { title: '천천히 알아가며 친구로 지내기', line: '급하게 정하지 않고 서로 편한 속도를 찾았다.', delta: { wisdom: 2, friends: 1 } }] },
  { age: 15, title: '친구의 게임 파티 초대', tag: '게임 이벤트', story: '친구가 팀 게임에 한 자리가 빈다며 같이 하자고 했다. 처음이라 규칙도 낯설고, 내 실수로 팀이 지면 어쩌나 걱정된다.', choices: [{ title: '친구에게 기본부터 배우며 같이 하기', line: '모르는 건 바로 물어보고, 한 판씩 하며 팀 호흡을 익혔다.', delta: { friends: 2, wisdom: 1 } }, { title: '연습 모드에서 조작부터 익히기', line: '몇 번 연습하고 나니 실전에서도 당황하지 않았다.', delta: { intelligence: 1, nerve: 1 } }, { title: '숙제할 시간을 먼저 정하고 한두 판 하기', line: '약속한 만큼 즐긴 뒤 할 일을 마치고 마음 편히 잤다.', delta: { health: 1, wisdom: 2 } }] },
  { age: 18, title: '친구 집에서 축구 게임 대결', tag: '게임 이벤트', story: '수능이 끝난 날 친구 집에 모였다. 축구 게임을 켜자 누가 제일 잘하는지 승부가 붙었고, 진 사람은 야식을 사기로 했다.', choices: [{ title: '차례를 정해 모두 한 경기씩 하기', line: '응원하고 놀리다 보니 경기보다 함께 웃은 시간이 더 길었다.', delta: { friends: 2, leadership: 1 } }, { title: '상대 전술을 보고 내 전술 바꿔보기', line: '경기 흐름을 읽는 재미를 알았고 다음 판엔 만회했다.', delta: { wisdom: 2, nerve: 1 } }, { title: '정한 경기 수만 하고 귀가하기', line: '아쉬웠지만 귀가 약속을 지켰고 다음 날 일정도 무사했다.', delta: { health: 1, friends: 1, wisdom: 1 } }] },
  { age: 20, title: '새벽까지 이어진 게임 약속', tag: '게임 이벤트', story: '친구들과 협동 게임을 시작했다. 마지막 판만 하자는 말이 몇 번 반복되자 내일 일정과 재미 사이에서 선택해야 한다.', choices: [{ title: '다음 모임 날짜를 잡고 오늘은 종료하기', line: '아쉬움은 남았지만 다음 약속이 생겼고 잠도 챙겼다.', delta: { friends: 2, health: 1, wisdom: 1 } }, { title: '친구들과 목표를 깰 때까지 더 하기', line: '결국 성공해 다 같이 환호했지만 다음 날 알람은 못 들었다.', delta: { friends: 2, health: -2, nerve: 1 } }, { title: '게임을 끄고 다른 취미도 찾아보기', line: '산책과 새 취미를 시작하니 하루가 게임 말고도 꽉 찼다.', delta: { health: 2, luck: 1 } }] },
  { age: 19, title: '담배를 권유받은 날', tag: '선택의 순간', story: '모임 밖에서 누군가 담배를 권한다. 어색한 분위기 속에서도 내 선택은 내가 정할 수 있다.', choices: [{ title: '호기심에 한 번 피워보기', line: '잠깐의 호기심 뒤에 냄새와 건강 걱정이 따라왔다. 이후 끊을지 고민하게 됐다.', delta: { health: -2, cash: -1, nerve: 1 } }, { title: '정중하게 거절하고 자리 옮기기', line: '처음엔 어색했지만 곧 다른 이야기로 넘어갔다.', delta: { health: 1, nerve: 2 } }, { title: '담배 대신 음료를 들고 대화 이어가기', line: '권유를 부드럽게 넘기고 대화는 계속 이어졌다.', delta: { friends: 1, health: 1, wisdom: 1 } }] },
  { age: 20, title: '첫 술자리', tag: '선택의 순간', story: '새로운 사람들과 첫 술자리에 앉았다. 분위기에 휩쓸리지 않고 내 속도와 귀가 방법을 정해야 한다.', choices: [{ title: '천천히 마시며 중간중간 물 마시기', line: '대화는 즐기고 다음 날 일정도 무리 없이 소화했다.', delta: { friends: 2, health: 1, wisdom: 1 } }, { title: '술은 사양하고 음식과 대화 즐기기', line: '술 없이도 웃을 일은 충분했고 귀갓길도 편했다.', delta: { health: 1, nerve: 1, friends: 1 } }, { title: '분위기에 휩쓸려 과하게 마시기', line: '그날 기억은 흐릿했고 다음 날 약속은 취소했다.', delta: { health: -3, cash: -1, friends: -1 } }] },
  { age: 26, title: '눈 떠보니 판타지 세계', tag: '이세계 이벤트', story: '익숙한 출근길 대신 숲 한가운데서 눈을 떴다. 주머니엔 교통카드, 휴대폰 배터리는 2%, 앞에는 말하는 슬라임이 있다.', choices: [{ title: '슬라임에게 길을 물어보기', line: '슬라임은 지도를 거꾸로 들고 있었지만 의외로 친절했다.', delta: { friends: 1, luck: 2, nerve: 1 } }, { title: '마왕성보다 마을 도서관부터 찾기', line: '마법보다 안내 책자가 먼저라는 걸 증명했다.', delta: { wisdom: 2, intelligence: 1 } }, { title: '길드에 가입해 퀘스트 받기', line: '초보 퀘스트 보상으로 양파 세 개와 길드 단체복을 받았다.', delta: { leadership: 1, friends: 1, nerve: 2 } }] },
  { age: 29, title: '용이 관리비를 내러 왔다', tag: '황당 이벤트', story: '아파트 주차장에 용이 착륙했다. 불은 뿜지 않고 관리사무소에 “이번 달 관리비 카드 돼요?”라고 묻는다.', choices: [{ title: '주민 대표로 안내문부터 붙이기', line: '엘리베이터 공지에 ‘용 주차 구역’이 추가됐다.', delta: { leadership: 2, wisdom: 1 } }, { title: '용에게 동네 맛집을 소개하기', line: '용은 냉면을 좋아했고 친구 단톡방에 맛집 후기를 남겼다.', delta: { friends: 2, luck: 1 } }, { title: '사진을 찍고 아무 일 없던 척하기', line: '사진은 흔들렸지만 동네 커뮤니티 조회 수는 폭발했다.', delta: { nerve: 1, luck: 2 } }] },
  { age: 34, title: '단체방에서 시작된 시간 역행', tag: '황당 이벤트', story: '“그때 그 선택 다시 할래?”라는 투표를 눌렀더니 진짜 과거로 돌아왔다. 다행히 단체방 비밀번호는 그대로다.', choices: [{ title: '친구들에게 미래를 알려주기', line: '아무도 안 믿었지만 모임 장소 예약은 미리 성공했다.', delta: { friends: 2, leadership: 1, luck: 1 } }, { title: '바꾸고 싶은 선택 하나만 고치기', line: '큰 사건 대신 어색했던 사과를 먼저 건넸다.', delta: { wisdom: 2, nerve: 1 } }, { title: '미래의 나에게 밈을 보내기', line: '과거의 내가 웃다가 중요한 알림을 놓쳤다.', delta: { luck: 2, friends: 1 } }] },
];

const elementaryGrades: Chapter[] = [
  { age: 8, title: '초1, 새 친구와 첫 급식', tag: '초1', story: '새 교실에서 친구 이름을 외우고 급식 줄도 익혀야 한다. 가장 먼저 해보고 싶은 일은?', choices: [{ title: '옆자리 친구에게 먼저 인사하기', line: '같이 놀 친구가 생겼고 다음 날 준비물도 챙겨줬다.', delta: { friends: 2, nerve: 1 } }, { title: '운동장에서 공놀이에 끼기', line: '뛰어놀며 친구들과 금세 친해졌다.', delta: { health: 1, friends: 1 } }, { title: '급식 메뉴를 꼼꼼히 살피기', line: '오늘의 반찬 정보를 알려주는 인기인이 됐다.', delta: { intelligence: 1, nerve: 1 } }] },
  { age: 9, title: '초2, 처음 맡은 역할', tag: '초2', story: '모둠 활동에서 역할을 나눠야 한다. 발표도 만들기도 조금씩 자신이 생겼다.', choices: [{ title: '발표를 맡아 연습하기', line: '목소리는 떨렸지만 끝까지 발표했고 칭찬을 들었다.', delta: { nerve: 2, intelligence: 1 } }, { title: '친구들 의견을 모아 정리하기', line: '각자 하자는 걸 한 장에 정리해 모둠이 편해졌다.', delta: { leadership: 1, friends: 1 } }, { title: '그림과 꾸미기를 맡기', line: '발표 자료가 눈에 띄어 모둠 친구들이 고마워했다.', delta: { wisdom: 1, friends: 1 } }] },
  { age: 10, title: '초3, 받아쓰기와 작은 약속', tag: '초3', story: '새 과목이 늘고 받아쓰기 시험도 있다. 친구와 한 약속을 지키면서 공부할 방법을 고른다.', choices: [{ title: '매일 조금씩 읽고 쓰기', line: '한 번에 오래 하지 않아도 틀리는 낱말이 줄었다.', delta: { intelligence: 2, wisdom: 1 } }, { title: '친구와 문제를 내고 맞히기', line: '퀴즈처럼 하다 보니 둘 다 더 잘 외웠다.', delta: { intelligence: 1, friends: 1 } }, { title: '약속한 놀이 시간을 먼저 지키기', line: '놀고 나서 숙제를 마쳐 마음이 편했다.', delta: { health: 1, wisdom: 1 } }] },
  { age: 11, title: '초4, 반 대항전 준비', tag: '초4', story: '반 친구들이 운동회와 학예회 중 하나를 준비한다. 내 장점을 어디에 보탤까?', choices: [{ title: '계주 연습을 꾸준히 하기', line: '기록도 좋아지고 응원하는 친구도 늘었다.', delta: { health: 2, nerve: 1 } }, { title: '무대 순서와 소품 챙기기', line: '빠진 준비물이 없어 공연이 매끄럽게 끝났다.', delta: { leadership: 1, wisdom: 1 } }, { title: '친구들과 응원 구호 만들기', line: '구호가 유행어가 되어 다른 반도 따라 했다.', delta: { friends: 2, nerve: 1 } }] },
  { age: 12, title: '초5, 숙제와 취미 사이', tag: '초5', story: '숙제가 어려워지고 방과 후 시간도 바빠졌다. 좋아하는 일을 계속하면서 할 일을 챙길 방법은?', choices: [{ title: '주간 계획을 세워 나눠 하기', line: '계획표는 몇 번 고쳤지만 마감 직전의 허둥댐이 줄었다.', delta: { intelligence: 2, wisdom: 1 } }, { title: '친구와 도서관에서 같이 공부하기', line: '모르는 문제를 함께 풀고 끝나고 간식도 나눴다.', delta: { intelligence: 1, friends: 2 } }, { title: '취미 시간을 정하고 충분히 쉬기', line: '기분을 환기한 뒤 다시 책상에 앉을 힘이 생겼다.', delta: { health: 2, luck: 1 } }] },
  { age: 13, title: '초6, 졸업 전 마지막 학년', tag: '초6', story: '졸업과 중학교 입학이 가까워졌다. 마지막 학년을 어떤 기억으로 채우고 싶을까?', choices: [{ title: '후배에게 학교생활 알려주기', line: '작년의 내가 궁금했던 걸 알려주며 책임감이 생겼다.', delta: { leadership: 2, friends: 1 } }, { title: '중학교 과목을 미리 맛보기', line: '낯선 내용이 조금 익숙해져 새 출발이 덜 걱정됐다.', delta: { intelligence: 2, nerve: 1 } }, { title: '친구들과 졸업 앨범 추억 만들기', line: '사진마다 장난이 남았고 오래 볼 친구들도 생겼다.', delta: { friends: 2, wisdom: 1 } }] },
];

const eventSeeds = [
  { age: 10, title: '학급 발표 준비', story: '모둠 발표 전날 자료가 엉켰다. 서로 맡은 일을 다시 나눠야 한다.', choices: [{ title: '자료를 다시 정리해 역할 나누기', line: '마감 안에 발표를 끝냈고 다음엔 준비를 일찍 시작하기로 했다.', delta: { intelligence: 1, leadership: 1 } }, { title: '친구와 남아서 함께 마무리하기', line: '늦게까지 도와준 덕분에 모둠이 서로 더 믿게 됐다.', delta: { friends: 2, health: -1 } }, { title: '내용을 줄이고 핵심만 발표하기', line: '짧고 또렷한 발표로 질문까지 잘 받아냈다.', delta: { wisdom: 2, nerve: 1 } }] },
  { age: 17, title: '뜻밖의 팀 프로젝트', story: '관심 분야를 다룬 프로젝트 팀에 들어갈 기회가 왔다. 발표와 실무 중 어디를 맡을까?', choices: [{ title: '자료를 파고 결과를 정리하기', line: '준비한 내용을 실제 발표에 쓸 수 있어 뿌듯했다.', delta: { intelligence: 2, wisdom: 1 } }, { title: '팀을 모아 일정과 역할 챙기기', line: '서로 잘하는 일을 맡아 결과물을 제시간에 냈다.', delta: { leadership: 2, friends: 1 }, chain: 'project' }, { title: '익숙하지 않은 발표를 맡아보기', line: '긴장했지만 끝나고 나니 다음 기회도 도전할 만했다.', delta: { nerve: 2, luck: 1 } }] },
  { age: 20, title: '예상 밖의 진로 제안', story: '아르바이트나 학교에서 해온 일을 본 사람이 작은 기회를 제안했다. 지금 일정과 어떻게 맞출까?', choices: [{ title: '조건을 확인하고 시범으로 해보기', line: '작은 경험이 다음 진로를 생각할 재료가 됐다.', delta: { wisdom: 2, luck: 1 } }, { title: '친구와 함께 지원해보기', line: '서로 준비를 도우며 새로운 분야에 발을 들였다.', delta: { friends: 1, nerve: 2 } }, { title: '부족한 기술부터 배우고 도전하기', line: '배울 것을 정리해 연습한 뒤 기회를 잡았다.', delta: { intelligence: 2, nerve: 1 } }] },
  { age: 25, title: '생활비가 갑자기 빠듯해짐', story: '예상하지 못한 지출이 생겼다. 당장 필요한 것과 미뤄도 되는 일을 나눠야 한다.', choices: [{ title: '지출을 정리하고 예산 다시 짜기', line: '당장 큰돈은 아꼈고 생활비 흐름도 보이기 시작했다.', delta: { cash: 2, wisdom: 1 }, chain: 'budget' }, { title: '믿을 만한 사람과 해결책 상의하기', line: '도움을 주고받으며 혼자 끙끙대던 일을 풀었다.', delta: { friends: 2, nerve: 1 } }, { title: '추가 일감을 맡아 메우기', line: '수입은 늘었지만 쉬는 날을 꼭 챙기기로 했다.', delta: { cash: 2, health: -1, nerve: 1 } }] },
  { age: 31, title: '오래 미룬 연락', story: '예전 친구에게서 안부가 왔다. 바쁘다는 말만 하다 몇 달이 지나 있었다.', choices: [{ title: '시간을 정해 직접 만나기', line: '오랜만인데도 금세 예전처럼 이야기했다.', delta: { friends: 2, health: 1 }, chain: 'reconnect' }, { title: '먼저 미안하다고 솔직히 말하기', line: '짧은 사과가 대화를 다시 이어주는 계기가 됐다.', delta: { nerve: 2, wisdom: 1 } }, { title: '정기적으로 연락할 약속 만들기', line: '다음 약속을 잡아 관계가 다시 일상에 들어왔다.', delta: { leadership: 1, friends: 1 } }] },
];

const generatedEvents: Chapter[] = eventSeeds.flatMap((seed, seedIndex) => Array.from({ length: 9 }, (_, variant) => ({
  age: Math.max(8, Math.min(36, seed.age + variant - 4)),
  title: `${seed.title} · ${['갑작스러운 연락', '마감 하루 전', '새로운 팀원', '예상 밖의 변수', '선택의 갈림길', '도움의 손길', '우연한 만남', '계획 변경', '마지막 기회'][variant]}`,
  tag: '돌발 이벤트',
  story: `${seed.story} ${['처음 겪는 상황이라 주변 반응도 제각각이다.', '생각해 둔 계획을 조금 바꿔야 할 것 같다.', '이번 선택은 다음 일정에도 영향을 줄 수 있다.', '함께하는 사람들과 먼저 이야기를 나눠본다.', '결정할 시간은 많지 않지만 선택지는 몇 가지 있다.', '작은 도움을 청할 수도, 혼자 해결할 수도 있다.', '지금까지 해온 일이 뜻밖에 도움이 될지 모른다.', '결과가 어떻게 될지 확신할 수 없다.', '오늘의 판단이 다음 기회를 만들 수도 있다.'][variant]}`,
  choices: seed.choices.map((choice, choiceIndex) => ({ ...choice, title: `${choice.title}${variant % 3 === 0 ? '' : variant % 3 === 1 ? ' (이번엔 먼저)' : ' (함께)'}`, delta: { ...choice.delta, ...(seedIndex === 2 && choiceIndex === 1 ? { leadership: 1 } : {}) } })),
})));

const chainChapters: Record<string, Chapter> = {
  project: { age: 18, title: '프로젝트 뒤에 온 제안', tag: '연쇄 이벤트', story: '함께 프로젝트를 마친 팀원이 다음 공모전도 같이 하자고 연락했다. 이번엔 어떤 방식으로 이어갈까?', choices: [{ title: '팀을 다시 꾸려 더 큰 목표에 도전하기', line: '이전 경험 덕분에 역할이 빨리 정해졌고 결과도 한 단계 나아졌다.', delta: { leadership: 2, intelligence: 1, friends: 1 } }, { title: '배운 내용을 정리해 개인 작업으로 이어가기', line: '팀에서 얻은 아이디어를 내 방식으로 발전시켰다.', delta: { intelligence: 2, wisdom: 1 } }, { title: '고마움을 전하고 이번엔 쉬어가기', line: '관계는 이어졌고 지친 몸도 회복했다.', delta: { health: 2, friends: 1 } }] },
  budget: { age: 27, title: '예산표가 만든 다음 선택', tag: '연쇄 이벤트', story: '정리한 지출 내역에서 매달 새는 돈을 찾았다. 절약한 여유를 어디에 쓸까?', choices: [{ title: '배움이나 자격 준비에 투자하기', line: '준비한 것이 다음 기회에서 실질적인 경쟁력이 됐다.', delta: { intelligence: 2, cash: -1, luck: 1 } }, { title: '비상금을 만들어 두기', line: '갑작스러운 지출에도 당황하지 않을 여유가 생겼다.', delta: { cash: 2, wisdom: 1 } }, { title: '가까운 사람들과 짧은 여행 가기', line: '큰돈을 쓰진 않았지만 함께 보낸 시간이 오래 남았다.', delta: { friends: 2, health: 1, cash: -1 } }] },
  reconnect: { age: 33, title: '다시 이어진 친구의 부탁', tag: '연쇄 이벤트', story: '다시 가까워진 친구가 중요한 모임 준비를 함께 맡아달라고 했다. 둘이 힘을 합치면 더 잘할 수 있을까?', choices: [{ title: '친구와 역할을 나눠 준비하기', line: '서로 잘하는 일을 맡아 모임이 예상보다 크게 성공했다.', delta: { leadership: 2, friends: 2 } }, { title: '친구가 주도하도록 뒤에서 돕기', line: '친구가 빛날 수 있게 챙겨준 덕분에 신뢰가 깊어졌다.', delta: { wisdom: 2, friends: 1 } }, { title: '다음번을 기약하고 무리하지 않기', line: '솔직하게 일정 조정하자 관계도 편안하게 유지됐다.', delta: { health: 1, nerve: 1, friends: 1 } }] },
};

const extraChoicesByTag: Record<string, Choice[]> = {
  '초등학교 입학': [
    { title: '공책 대신 책상에 전부 적어두기', line: '책상은 훌륭한 메모장이었고 지우개로 지우다 숙제도 조금 지워졌다.', delta: { intelligence: 1, wisdom: 1 } },
    { title: '선생님 질문에 손부터 들기', line: '질문은 좋았고 답은 다음 시간에 같이 찾아보기로 했다.', delta: { intelligence: 1, nerve: 1 } },
  ],
  '중학교 졸업': [
    { title: '수행평가를 예고편부터 만들기', line: '발표보다 예고편 반응이 좋아 본편도 급히 살렸다.', delta: { friends: 1, nerve: 1 } },
    { title: '교과서를 베개 삼아 잠들기', line: '지식이 머리에 들어오진 않았지만 목은 편안했다.', delta: { health: 1, intelligence: -1 } },
  ],
  '고등학교 졸업': [
    { title: '계획표 색칠에 진심을 다하기', line: '계획표는 명작이 됐고 공부는 다음 칸으로 미뤄졌다.', delta: { wisdom: 1, nerve: 1 } },
    { title: '기출문제와 눈싸움하기', line: '먼저 눈을 깜빡인 건 너였지만 결국 한 장 풀었다.', delta: { intelligence: 2, health: -1 } },
  ],
  '군 복무': [
    { title: '모포 각을 예술 작품으로 만들기', line: '생활관에 전시하자는 말이 나왔지만 규정상 보류됐다.', delta: { leadership: 1, nerve: 1 } },
    { title: 'PX 메뉴를 족보처럼 정리하기', line: '후임들이 참고했지만 너는 또 다른 조합을 연구했다.', delta: { friends: 1, wisdom: 1, cash: -1 } },
  ],
  '인생 리셋 버튼?': [
    { title: '부동산 앱만 열두 개 비교하기', line: '저장한 매물은 늘었고 실제 방문은 아직 한 번이다.', delta: { wisdom: 1, nerve: 1 } },
    { title: '일단 낮잠 자고 다시 생각하기', line: '문제는 그대로였지만 체력은 꽤 회복됐다.', delta: { health: 2, nerve: -1 } },
  ],
  '바보이반': [
    { title: '모임 공지를 시처럼 작성하기', line: '장소와 시간이 운율을 탔고 참석 여부는 여전히 미정이다.', delta: { friends: 1, leadership: 1 } },
    { title: '단체 사진에서 모두 눈 뜨게 만들기', line: '연속 촬영 37장 끝에 한 장은 모두가 눈을 떴다.', delta: { nerve: 1, friends: 1 } },
  ],
  '돌발 이벤트': [
    { title: '상황판을 그리고 작전명 붙이기', line: '작전명은 거창했지만 핵심은 결국 우산 하나였다.', delta: { wisdom: 1, leadership: 1 } },
    { title: '아무도 안 맡은 일을 일단 맡기', line: '일은 늘었지만 친구들이 간식을 들고 합류했다.', delta: { friends: 1, nerve: 1 } },
  ],
  '뜻밖의 만남': [
    { title: '어색함을 깨려고 날씨부터 이야기하기', line: '날씨에서 시작한 대화가 좋아하는 음식까지 갔다.', delta: { friends: 1, nerve: 1 } },
    { title: '명함 대신 웃긴 별명 교환하기', line: '연락처 이름은 이상해졌지만 서로 기억은 확실해졌다.', delta: { friends: 2, luck: 1 } },
  ],
  '갈림길 이벤트': [
    { title: '장단점을 표로 만들고 표에 투표하기', line: '표는 만장일치였고 마지막 결정은 가위바위보였다.', delta: { wisdom: 2, leadership: 1 } },
    { title: '일단 하루만 체험해보기', line: '하루 체험이 생각보다 많은 답을 알려줬다.', delta: { luck: 1, wisdom: 1 } },
  ],
  '뜻밖의 기회': [
    { title: '기회가 맞는지 검색하다 마감 직전에 신청하기', line: '제출 버튼을 누른 순간 마감 시계가 1초 남았다.', delta: { nerve: 2, luck: 1 } },
    { title: '친구에게 먼저 같이 하자고 연락하기', line: '혼자였으면 망설였을 일을 둘이서 시작했다.', delta: { friends: 2, leadership: 1 } },
  ],
  '설레는 이벤트': [
    { title: '답장 초안을 친구 셋에게 검토받기', line: '답장보다 회의가 길어졌고 결국 처음 쓴 문장을 보냈다.', delta: { friends: 1, wisdom: 1 } },
    { title: '좋아하는 메뉴를 물어보고 맛집 예약하기', line: '예약은 성공했고 메뉴 선택은 현장에서 다시 고민했다.', delta: { nerve: 1, friends: 1 } },
  ],
  '게임 이벤트': [
    { title: '졌던 장면을 같이 돌아보고 다음 판에 적용하기', line: '친구가 알려준 한 가지를 써먹어 다음 경기에서 만회했다.', delta: { wisdom: 1, nerve: 1 } },
    { title: '진 사람도 웃을 수 있게 간식 내기 정하기', line: '승부는 치열했지만 끝나고 다 같이 편의점에 갔다.', delta: { friends: 2, nerve: 1 } },
  ],
  '선택의 순간': [
    { title: '내 속도를 말하고 다른 음료 주문하기', line: '처음엔 눈치가 보였지만 곧 자연스러운 선택이 됐다.', delta: { health: 1, nerve: 2 } },
    { title: '귀가 계획부터 정해두기', line: '막차 시간과 택시비를 확인해 마음이 한결 편해졌다.', delta: { wisdom: 2, cash: 1 } },
  ],
  '이세계 이벤트': [
    { title: '마왕에게 바보이반 단체 초대장 보내기', line: '마왕은 읽씹했지만 슬라임 열두 마리가 참석 의사를 밝혔다.', delta: { leadership: 2, friends: 1 } },
    { title: '슬라임에게 한국어 받아쓰기 시키기', line: '슬라임은 완벽히 따라 썼고 공책을 젤리처럼 먹었다.', delta: { intelligence: 1, wisdom: 1 } },
  ],
  '황당 이벤트': [
    { title: '주변 사람과 해결 방법 의논하기', line: '서로 아이디어를 보태 예상 밖의 해법을 찾았다.', delta: { wisdom: 1, friends: 1 } },
    { title: '단체방 투표로 해결책 정하기', line: '투표 결과는 나왔고 모두가 왜 투표했는지는 잊었다.', delta: { leadership: 1, friends: 1 } },
  ],
};

function withFiveChoices(chapter: Chapter): Chapter {
  const extras = extraChoicesByTag[chapter.tag] || [];
  return { ...chapter, choices: [...chapter.choices, ...extras].slice(0, 5) };
}

function consequenceChapter(choice: Choice, age: number, stats: Stats): Chapter | null {
  const d = choice.delta;
  if ((d.intelligence || 0) >= 2 && age < 20) return {
    age: age + 1, tag: '연쇄 이벤트', title: '지난번 공부가 빛을 발할 때',
    story: '전에 익혀 둔 내용이 이번 과제에 다시 나왔다. 친구도 풀이를 궁금해한다.',
    choices: [
      { title: '친구에게 풀이를 설명하기', line: '설명하면서 이해도 깊어졌다.', delta: { friends: 1, intelligence: 1 } },
      { title: '응용 문제까지 풀어보기', line: '지난 공부를 응용해 어려운 문제도 풀었다.', delta: { intelligence: 2, wisdom: 1 } },
      { title: '과제를 마치고 쉬기', line: '여유가 생겨 충분히 쉬었다.', delta: { health: 2 } },
    ],
  };
  if ((d.leadership || 0) >= 1 && stats.friends >= 4) return {
    age: age + 1, tag: '연쇄 이벤트', title: '다시 찾아온 팀원의 부탁',
    story: '지난번 함께했던 사람이 이번에도 진행을 맡아달라고 연락했다.',
    choices: [
      { title: '팀을 꾸리고 역할을 나누기', line: '지난 경험 덕분에 준비가 순조로웠다.', delta: { leadership: 2, friends: 1 } },
      { title: '이번에는 팀원을 돕기', line: '다른 사람의 진행을 도우며 신뢰를 쌓았다.', delta: { wisdom: 2, friends: 1 } },
      { title: '일정이 어려워 정중히 거절하기', line: '일정을 지키고 다음 기회를 약속했다.', delta: { health: 1, nerve: 1 } },
    ],
  };
  if ((d.cash || 0) < 0 && age >= 20) return {
    age: age + 1, tag: '연쇄 이벤트', title: '지출 뒤에 남은 고민',
    story: '지난번 지출 이후 예상 못 한 생활비가 생겼다. 남은 돈을 살펴봐야 한다.',
    choices: [
      { title: '지출을 줄이고 예산 다시 짜기', line: '생활비를 조절해 여유를 되찾았다.', delta: { cash: 1, wisdom: 2 } },
      { title: '추가 일감을 구하기', line: '수입은 늘었지만 피로도 쌓였다.', delta: { cash: 2, health: -1 } },
      { title: '큰 지출을 미루기', line: '당장 필요한 돈을 지켰다.', delta: { wisdom: 1, health: 1 } },
    ],
  };
  if ((d.friends || 0) >= 2) return {
    age: age + 1, tag: '연쇄 이벤트', title: '친구가 다시 보낸 연락',
    story: '지난번 함께 시간을 보낸 친구가 새 모임을 제안했다.',
    choices: [
      { title: '직접 모임을 준비하기', line: '친구들이 준비를 도와 모임이 열렸다.', delta: { leadership: 1, friends: 2 } },
      { title: '가까운 친구와만 만나기', line: '편안한 대화로 관계가 깊어졌다.', delta: { friends: 2, health: 1 } },
      { title: '다음 기회로 약속 미루기', line: '일정을 조율하고 다음 약속을 잡았다.', delta: { wisdom: 1, nerve: 1 } },
    ],
  };
  return null;
}

const fantasyJourneyChoices: Choice[] = [
  { title: '길드에 등록하고 의뢰를 받기', line: '길드원증은 나무판자였지만 의뢰 수당은 진짜 동전이었다.', delta: { leadership: 1, friends: 1, cash: 2 } },
  { title: '마법 도서관에서 주문을 익히기', line: '주문은 외웠고 도서관 연체료는 아직 모른 척하고 있다.', delta: { intelligence: 2, wisdom: 1 } },
  { title: '슬라임 운반 알바로 여비 벌기', line: '슬라임은 미끄러웠고 동전 주머니는 조금 묵직해졌다.', delta: { cash: 2, health: -1, luck: 1 } },
  { title: '마을 사람들과 파티를 꾸려 탐험하기', line: '새 동료가 생겼다. 지도는 또 거꾸로 들고 출발했다.', delta: { friends: 2, nerve: 1, leadership: 1 } },
  { title: '귀환 포털의 단서를 찾아다니기', line: '포털은 못 찾았지만 바보이반 단체방 신호와 비슷한 문양을 발견했다.', delta: { wisdom: 1, luck: 2, nerve: 1 } },
];

function fantasyChapter(chapter: Chapter, returnToReality = false): Chapter {
  if (returnToReality) return {
    ...chapter,
    title: '2026년, 바보이반에서 현실 복귀',
    story: '긴 모험 끝에 바보이반의 단체방 알림이 포털처럼 열렸다. 익숙한 친구들이 있는 현실로 돌아갈 마지막 순간이다.',
    choices: [
      { title: '바보이반 친구들과 귀환 주문 외우기', line: '친구들이 이름을 하나씩 불렀고 포털이 열렸다. 드디어 현실의 정모 장소에 도착했다.', delta: { friends: 2, leadership: 1 } },
      { title: '호카게에게 포털 개통을 부탁하기', line: '호카게는 결재를 마쳤고 귀환 허가가 떨어졌다. 모임 공지도 함께 도착했다.', delta: { leadership: 2, wisdom: 1 } },
      { title: '왕국 친구들에게 작별 인사하고 돌아가기', line: '슬라임 동료에게 인사한 뒤 현실로 돌아왔다. 다음 정모 이야기가 벌써 시작됐다.', delta: { friends: 2, nerve: 1 } },
      { title: '용을 정모 게스트로 초대하기', line: '용은 참석 투표에 찬성을 눌렀고, 모두가 현실에서 다시 만났다.', delta: { luck: 2, friends: 1 } },
      { title: '포털 앞에서 단체 사진 찍고 귀환하기', line: '사진은 흔들렸지만 다 같이 현실로 돌아오는 데 성공했다.', delta: { friends: 1, wisdom: 1, leadership: 1 } },
    ],
  };
  return {
    ...chapter,
    title: chapter.age < 30 ? '길드 의뢰, 돌아갈 단서를 찾아서' : chapter.age < 34 ? '왕국 수호 작전' : '귀환 포털의 마지막 단서',
    tag: '이세계 여정',
    story: chapter.age < 30
      ? '마법 왕국의 길드에 머물며 동료와 여비를 모았다. 현실로 돌아갈 포털의 위치를 알아내려면 다음 의뢰를 해결해야 한다.'
      : chapter.age < 34
        ? '왕국 곳곳의 균열이 커지고 있다. 동료들과 마을을 지키면서 현실의 바보이반에게 닿을 신호를 찾는다.'
        : '바보이반 단체방의 익숙한 알림음이 마법 수정에서 울렸다. 이 신호가 현실로 돌아갈 마지막 열쇠다.',
    choices: fantasyJourneyChoices,
  };
}

function makeChapters(endAge = 30): Chapter[] {
  const baseRoute = chapters.map((chapter, index) => {
    const variants = storyVariants[index];
    const variant = variants[Math.floor(Math.random() * variants.length)];
    const next = { ...chapter, ...variant };
    if (index === 3) return { ...next, choices: [] };
    if (index === 5) {
      const shuffledJobs = [...occupations].sort(() => Math.random() - 0.5).slice(0, 4);
      return { ...next, choices: [...shuffledJobs.map((job, jobIndex) => ({
        title: `${job}의 길`, occupation: job,
        line: [`전문성을 쌓아 믿고 맡길 수 있는 사람이 됐다. 실력은 쌓이고 일정표도 빽빽해졌다.`, `새로운 시도를 이어가며 예상 못 한 기회를 잡았다. 주변에 네 편도 늘었다.`, `꾸준히 배우고 팀과 성과를 나눴다. 월급날엔 작은 축하를 챙겼다.`, `첫 출근 날 사원증을 뒤집어 달았지만 업무는 잘 해냈다.`][jobIndex],
        delta: [{ wisdom: 2, cash: 1, health: -1 }, { nerve: 2, luck: 1, leadership: 1 }, { friends: 1, cash: 2, wisdom: 1 }, { intelligence: 1, cash: 1, nerve: 1 }][jobIndex],
      })), { title: '당분간 직업 없이 지내기', line: '구직은 천천히 하고 잠부터 보충했다. 낮잠 일정만큼은 매일 정확했다.', occupation: '', delta: { health: 2, cash: -2, luck: 1 } }] };
    }
    return next;
  });
  const middleHighGrades: Chapter[] = [
    { age: 14, title: '중1, 첫 시험과 새 친구', tag: '중1', story: '교과서가 늘고 반 친구도 달라졌다. 첫 시험을 앞두고 공부 습관을 정할 때다.', choices: [{ title: '매일 조금씩 복습하기', line: '처음엔 20분이었는데 시험 전날 벼락치기 시간이 줄었다.', delta: { intelligence: 2, wisdom: 1 } }, { title: '친구들과 문제를 서로 내기', line: '틀린 문제를 설명하다가 네가 제일 많이 배웠다.', delta: { intelligence: 2, friends: 1 } }, { title: '시험은 잠깐 잊고 동아리 활동하기', line: '무대는 성공했고 시험 범위는 조금 낯설어졌다.', delta: { friends: 2, nerve: 1, intelligence: -1 } }, { title: '요약 노트를 색깔별로 꾸미기', line: '노트는 교재보다 예뻤고 내용도 제법 남았다.', delta: { intelligence: 1, wisdom: 1 } }, { title: '시험 전날 기적을 기대하기', line: '기적 대신 알람이 울렸지만 아직 시간이 조금 남아 있었다.', delta: { luck: 1, intelligence: -1 } }] },
    { age: 15, title: '중2, 수행평가 폭탄', tag: '중2', story: '수행평가와 시험이 겹쳤다. 책상에는 프린트가 쌓였고 단체방에는 “누가 발표할래?”가 올라왔다.', choices: [{ title: '일정을 나눠 계획표대로 공부하기', line: '계획표는 두 번 수정됐지만 제출은 제시간에 했다.', delta: { intelligence: 2, wisdom: 1 } }, { title: '친구들과 서로 가르쳐주기', line: '설명하다 모르는 부분을 발견해 같이 다시 공부했다.', delta: { intelligence: 2, friends: 1 } }, { title: '발표 자료를 밈으로 채우기', line: '반응은 폭발했고 선생님은 출처를 물었다.', delta: { nerve: 2, friends: 1 } }, { title: '좋아하는 과목부터 깊게 파기', line: '한 과목의 자신감이 다른 과목까지 조금 번졌다.', delta: { intelligence: 2, nerve: 1 } }, { title: '프린트를 베개 옆에 두고 자기', line: '지식은 종이에 남았지만 잠은 충분히 잤다.', delta: { health: 1, intelligence: -1 } }] },
    { age: 16, title: '중3, 고등학교 선택의 날', tag: '중3', story: '고등학교와 진로 이야기가 현실이 됐다. 마지막 중학교 시험을 준비하며 다음 단계를 생각한다.', choices: [{ title: '취약 과목을 정해 집중 보충하기', line: '약점이 사라지진 않았지만 점수는 조금씩 올랐다.', delta: { intelligence: 3, health: -1 } }, { title: '진로에 맞는 과목과 학교 알아보기', line: '상담 선생님과 이야기하며 막연한 고민이 계획이 됐다.', delta: { intelligence: 1, wisdom: 2 } }, { title: '친구들과 함께 공부 모임 만들기', line: '간식 담당은 인기였고 문제 풀이 담당도 생겼다.', delta: { intelligence: 2, friends: 2 } }, { title: '체육대회 준비에 올인하기', line: '계주에서 활약했지만 시험 범위는 그대로였다.', delta: { health: 2, friends: 1, intelligence: -1 } }, { title: '시험 끝난 뒤의 나에게 맡기기', line: '미래의 내가 조금 원망했지만 아직 만회할 기회는 있다.', delta: { nerve: 1, intelligence: -2 } }] },
    { age: 17, title: '고1, 내신과 새 생활', tag: '고1', story: '고등학교 첫 내신 성적표가 나왔다. 중학교와 다른 시험 방식에 맞춰 공부 루틴을 다시 짠다.', choices: [{ title: '수업 당일 복습을 시작하기', line: '쌓이는 프린트가 줄고 질문할 거리도 또렷해졌다.', delta: { intelligence: 3, wisdom: 1 } }, { title: '야자와 휴식 시간을 균형 있게 나누기', line: '무리한 밤샘은 줄고 다음 날 집중이 나아졌다.', delta: { intelligence: 2, health: 1 } }, { title: '동아리와 친구 관계에 힘주기', line: '학교생활은 풍성해졌고 시험 준비는 조금 밀렸다.', delta: { friends: 2, nerve: 1, intelligence: -1 } }, { title: '선배 노트를 빌려 공부하기', line: '선배의 필기와 간식 추천을 함께 받았다.', delta: { intelligence: 2, friends: 1 } }, { title: '내신 등급을 운에 맡기기', line: '성적표는 운보다 출석과 복습을 더 잘 기억했다.', delta: { luck: 1, intelligence: -2 } }] },
    { age: 18, title: '고2, 모의고사와 진로 고민', tag: '고2', story: '모의고사 점수와 내신이 동시에 신경 쓰인다. 지금의 공부법을 유지할지, 목표를 다시 정할지 고른다.', choices: [{ title: '오답을 모아 약점부터 메우기', line: '틀린 문제를 다시 보니 실수가 반복되는 이유가 보였다.', delta: { intelligence: 3, wisdom: 1 } }, { title: '관심 학과 기준으로 과목을 챙기기', line: '목표가 생기자 공부할 이유도 조금 선명해졌다.', delta: { intelligence: 2, nerve: 1 } }, { title: '친구와 모의 면접 연습하기', line: '답변은 다듬어졌고 친구의 별명도 하나 생겼다.', delta: { friends: 2, nerve: 1, intelligence: 1 } }, { title: '모의고사 끝나고 푹 쉬기', line: '하루 쉬고 돌아오니 다시 책을 펼칠 힘이 생겼다.', delta: { health: 2, intelligence: 1 } }, { title: '성적표 숫자와 협상 시도하기', line: '숫자는 협상에 응하지 않았지만 다음 계획은 세웠다.', delta: { wisdom: 1, intelligence: -1 } }] },
    { age: 19, title: '고3, 마지막 내신과 수능 준비', tag: '고3', story: '마지막 내신과 수능이 다가온다. 성적표는 지금까지의 선택을 보여주고, 남은 기간의 계획도 바꿀 수 있다.', choices: [{ title: '기출을 풀고 오답을 반복하기', line: '틀린 문제는 다시 만났고 이번엔 반갑지 않게 맞혔다.', delta: { intelligence: 3, health: -1 } }, { title: '수면을 지키며 매일 정해진 양 공부하기', line: '밤샘 대신 꾸준함을 골랐고 시험 당일 덜 졸았다.', delta: { intelligence: 2, health: 1 } }, { title: '친구와 서로 설명하며 공부하기', line: '모르는 걸 설명하는 동안 기억에 더 오래 남았다.', delta: { intelligence: 2, friends: 1 } }, { title: '수시 자기소개와 면접 준비하기', line: '내가 해온 활동을 정리하니 진로도 구체적으로 보였다.', delta: { intelligence: 1, nerve: 2, wisdom: 1 } }, { title: '시험장에 가져갈 간식부터 고르기', line: '간식 선택은 완벽했고 공부도 조금은 했다.', delta: { luck: 1, intelligence: 1 } }] },
  ];
  // Job events are rolled once per run. Their choices depend on the current employment state.
  const jobEvents = [
    ['채용 공고가 올라왔다', '관심 있던 분야의 채용 소식이 왔다. 지금의 상황에 맞춰 다음 행동을 고르자.'],
    ['다음 경력을 고민하는 날', '주변에서 일 이야기가 오간다. 준비와 일자리 중 지금 필요한 것을 선택한다.'],
    ['뜻밖의 면접 연락', '지원하거나 알아봤던 곳에서 연락이 왔다. 조건을 확인하고 진로를 정할 때다.'],
    ['새로운 일의 기회', '지금까지 쌓은 경험을 살릴 수 있는 선택지가 생겼다.'],
  ];
  const jobCount = randomInt(1, 3);
  const slots = new Set<number>();
  while (slots.size < jobCount) slots.add(randomInt(1, adultChapters.length - 2));
  const adultRoute: Chapter[] = adultChapters.flatMap((item, index) => {
    const chaptersForSlot: Chapter[] = [{ ...item, tag: index === 0 ? (Math.random() < 0.5 ? '취업 준비 사건' : '취업 사건') : item.tag }];
    if (slots.has(index)) {
      const [title, story] = jobEvents[randomInt(0, jobEvents.length - 1)];
      const tag = ['취업 준비 사건', '취업 사건', '이직 사건'][randomInt(0, 2)];
      chaptersForSlot.push({ age: item.age, tag, title, story, choices: [] });
    }
    return chaptersForSlot;
  }).map((item, index, items) => ({
    ...item,
    age: index === items.length - 1 ? endAge : Math.min(endAge - 1, 25 + Math.floor(index * Math.max(1, endAge - 25) / (items.length - 1))),
  }));
  const route = [...elementaryGrades, ...baseRoute.slice(0, 5).flatMap(chapter => chapter.tag === '초등학교 입학' || chapter.tag === '고등학교 졸업' ? [] : chapter.tag === '중학교 졸업' ? middleHighGrades : [chapter]), ...adultRoute];
  const randomOrder = <T,>(items: T[]) => {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
      const swap = randomInt(0, index);
      [result[index], result[swap]] = [result[swap], result[index]];
    }
    return result;
  };
  const shuffledEvents = randomOrder([...events, ...generatedEvents].filter(event => event.age < 25)).slice(0, randomInt(0, 4));
  for (const event of shuffledEvents) {
    const ageIndex = route.findIndex(item => item.age >= event.age);
    const min = Math.max(0, ageIndex);
    const nextAgeIndex = route.findIndex((item, index) => index > min && item.age > event.age);
    const max = nextAgeIndex > min ? nextAgeIndex - 1 : min;
    const insertion = min + Math.floor(Math.random() * (max - min + 1));
    route.splice(insertion, 0, event);
  }
  return route.map(chapter => chapter.tag === '대학 진학 결정' ? chapter : withFiveChoices(chapter));
}

const clampStat = (value: number) => Math.max(0, Math.min(10, value));
const randomInt = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
const makeInitialStats = (): Stats => ({ cash: randomInt(2, 6), money: randomInt(0, 100) * 10000, health: randomInt(4, 8), friends: randomInt(1, 5), nerve: randomInt(1, 5), wisdom: randomInt(1, 5), luck: randomInt(1, 5), leadership: randomInt(1, 4), intelligence: randomInt(25, 55) });
const estimateCsatScore = (intelligence: number, aptitude: number) => Math.max(35, Math.min(99, Math.round(35 + intelligence * 0.6 + aptitude)));
const estimateToeicScore = (stats: Stats) => Math.max(10, Math.min(990, Math.round((250 + stats.intelligence * 5.6 + stats.luck * 9 + randomInt(-40, 40)) / 5) * 5));
const militaryChoices = (toeicScore: number): Choice[] => [
  { title: '육군 복무', militaryBranch: '육군', line: '야전 훈련과 부대 생활을 두루 경험했다. 체력과 현장 대응력이 붙었다.', delta: { health: 2, nerve: 1, leadership: 1 } },
  { title: '공군 복무', militaryBranch: '공군', line: '기지 방호와 항공 작전 지원 임무를 맡았다. 절차를 지키는 습관과 전문성이 생겼다.', delta: { wisdom: 2, intelligence: 1, health: -1 } },
  { title: '해군 복무', militaryBranch: '해군', line: '함정과 바다에서 생활하며 좁은 공간의 협업과 규칙적인 당직에 익숙해졌다.', delta: { friends: 2, wisdom: 1, health: -1 } },
  { title: '해병대 복무', militaryBranch: '해병대', line: '강도 높은 훈련과 팀 임무를 버텨냈다. 동료와 함께 끝까지 해내는 자신감이 생겼다.', delta: { health: 2, nerve: 2, friends: 1 } },
  { title: '카투사 지원', militaryBranch: '육군', katusa: true, line: 'TOEIC 성적과 추첨 결과를 확인했다.', delta: { health: 1, nerve: 1, intelligence: 1, wisdom: 1 } },
];
const csatGrade = (score: number) => score >= 96 ? 1 : score >= 89 ? 2 : score >= 77 ? 3 : score >= 60 ? 4 : score >= 40 ? 5 : score >= 23 ? 6 : score >= 11 ? 7 : score >= 4 ? 8 : 9;
const formatKrw = (amount: number) => `${new Intl.NumberFormat('ko-KR').format(Math.max(0, Math.round(amount || 0)))}원`;
const fitnessAge = (actualAge: number, health: number) => Math.max(18, Math.min(80, actualAge + (5 - health) * 2));
const overallScore = (stats: Stats) => Math.max(0, Math.min(100, stats.cash + stats.health + stats.friends + stats.nerve + stats.wisdom + stats.luck + stats.leadership + Math.round(stats.intelligence * 0.3)));
const fitnessDescription = (actualAge: number, health: number) => {
  const difference = fitnessAge(actualAge, health) - actualAge;
  return difference < 0 ? `실제 나이보다 ${Math.abs(difference)}살 젊은 체력으로 느껴진다.` : difference > 0 ? `실제 나이보다 ${difference}살 더 피곤한 체력 상태다.` : '실제 나이와 비슷한 체력 상태다.';
};
const cashRateAtAge = (age: number) => age < 14 ? 10000 : age < 19 ? 30000 : age < 22 ? 100000 : age < 25 ? 350000 : 800000;
const scoreExplanation = (name: string, score: number) => {
  const high = name === '지능' ? score >= 75 : score >= 8;
  const low = name === '지능' ? score <= 35 : score <= 3;
  const descriptions: Record<string, [string, string, string]> = {
    '인연': ['새 관계는 천천히 쌓지만, 믿는 사람과는 오래 가는 편.', '가까운 사람을 꾸준히 챙기며 관계를 이어가는 편.', '사람들을 자연스럽게 모으고 분위기를 살리는 중심 역할.'],
    '배짱': ['확신이 설 때까지 살피고 움직이는 신중한 편.', '필요한 순간엔 한 걸음 나서서 기회를 잡는 편.', '망설이기보다 먼저 시도하고 길을 여는 추진력.'],
    '지능': ['새로운 내용을 익히는 데 시간이 걸리지만 차근차근 따라잡는 편.', '배운 내용을 이해하고 필요한 때 활용하는 편.', '이해와 응용이 빠르고 복잡한 문제도 풀어내는 편.'],
    '지혜': ['경험을 쌓으며 판단 기준을 만들어가는 중.', '상황을 비교하고 현실적인 선택을 하는 편.', '복잡한 상황을 빠르게 정리하고 실수를 줄이는 전략가.'],
    '운': ['큰 기회보다 꾸준한 준비로 결과를 만드는 편.', '기회가 오면 잡아내는 타이밍 감각이 있음.', '뜻밖의 기회를 자주 만나고, 그 순간을 결과로 연결함.'],
    '리더십': ['혼자 맡은 일을 차근차근 해내는 편.', '필요할 때 주변을 돕고 작은 팀을 이끄는 편.', '사람들을 모아 같은 목표로 움직이게 하는 힘이 있음.'],
  };
  const choices = descriptions[name];
  return choices ? choices[low ? 0 : high ? 2 : 1] : '';
};

function SavedScoreBreakdown({ stats, csatScore, age }: { stats: Stats; csatScore?: number; age: number }) {
  const rows = [
    ['통장', formatKrw(stats.money ?? 0), '실제 잔액. 직업 선택과 생활비 관련 선택이 반영됐다.'],
    ['체력 나이', `${fitnessAge(age, stats.health)}세`, fitnessDescription(age, stats.health)],
    ['인연', `${stats.friends}/10`, scoreExplanation('인연', stats.friends)],
    ['배짱', `${stats.nerve}/10`, scoreExplanation('배짱', stats.nerve)],
    ['지능', `${stats.intelligence}/100`, `${scoreExplanation('지능', stats.intelligence)} 수능 평균 백분위 ${csatScore ?? '기록 없음'}${csatScore ? `, 예상 ${csatGrade(csatScore)}등급` : ''}.`],
    ['지혜', `${stats.wisdom}/10`, scoreExplanation('지혜', stats.wisdom)],
    ['운', `${stats.luck}/10`, scoreExplanation('운', stats.luck)],
    ['리더십', `${stats.leadership}/10`, scoreExplanation('리더십', stats.leadership)],
  ];
  return <div className="mt-3 grid gap-2 sm:grid-cols-2">{rows.map(([label, value, detail]) => <div key={label} className="rounded-lg border border-white/5 bg-white/[0.025] p-2.5"><strong className="text-[11px] text-gray-300">{label} · {value}</strong><p className="mt-1 text-[10px] leading-4 text-gray-500">{detail}</p></div>)}</div>;
}

export default function LifeScenario({ onBack, memberName, avatarUrl, token, onLogin }: { onBack: () => void; memberName: string | null; avatarUrl: string | null; token: string | null; onLogin: () => void }) {
  const [started, setStarted] = useState(false);
  const [area, setArea] = useState<Area>('양천구');
  const [birthYear, setBirthYear] = useState<1996 | 1997>(1996);
  const [activeChapters, setActiveChapters] = useState<Chapter[]>(chapters);
  const [occupation, setOccupation] = useState('');
  const [university, setUniversity] = useState('');
  const [major, setMajor] = useState('');
  const [csatScore, setCsatScore] = useState(0);
  const [previousCsat, setPreviousCsat] = useState<number | null>(null);
  const [csatComparison, setCsatComparison] = useState('');
  const [toeicScore, setToeicScore] = useState<number | null>(null);
  const [aptitudeRoll, setAptitudeRoll] = useState(0);
  const [step, setStep] = useState(0);
  const [stats, setStats] = useState<Stats>(makeInitialStats);
  const [history, setHistory] = useState<string[]>([]);
  const [profile, setProfile] = useState<LifeProfile>(emptyProfile);
  const [educationPath, setEducationPath] = useState('');
  const consequenceCount = useRef(0);
  const [lastLine, setLastLine] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [runs, setRuns] = useState<SavedRun[]>([]);
  const [otherRuns, setOtherRuns] = useState<SavedRun[]>([]);
  const [lastRun, setLastRun] = useState<SavedRun | null>(null);
  const [recordsLoaded, setRecordsLoaded] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const runId = useRef('');
  const savedRunId = useRef('');
  const schoolSet = schools[area];
  const [schoolIndex, setSchoolIndex] = useState(0);
  const [highSchoolOverride, setHighSchoolOverride] = useState('');
  const [schoolPercentile, setSchoolPercentile] = useState(100);
  const currentAge = 2026 - birthYear;
  const chapter = activeChapters[step];
  const topRuns = [...otherRuns].sort((left, right) => overallScore(right.stats) - overallScore(left.stats)).slice(0, 3);
  const defaultHighSchool = schoolSet.high[schoolIndex] === '양정고등학교' ? schoolSet.high[1] : schoolSet.high[schoolIndex];
  const schoolForStep = chapter?.tag.startsWith('초') ? schoolSet.elementary[schoolIndex] : chapter?.tag.startsWith('중') ? schoolSet.middle[schoolIndex] : chapter?.tag.startsWith('고') ? highSchoolOverride || defaultHighSchool : '';
  const universityStep = chapter?.tag === '대학 진학 결정' || chapter?.tag === '재수 후 대학 진학';
  useEffect(() => {
    if (chapter?.tag === '군 복무' && toeicScore === null) setToeicScore(estimateToeicScore(stats));
  }, [chapter?.tag, stats, toeicScore]);
  const universityShownChoices = useMemo(() => universityStep ? universityChoices(csatScore, (chapter?.age ?? 0) < 29) : [], [activeChapters, step, csatScore, universityStep, chapter?.tag, chapter?.age]);
  const baseChoices: Choice[] = adultChoices(chapter?.tag || '', profile, major) ?? (chapter?.tag === '군 복무' ? toeicScore === null ? [] : militaryChoices(toeicScore) : universityStep ? universityShownChoices : chapter?.choices || []);
  const contextualChoice: Choice | null = chapter?.tag === '첫 직장' && stats.intelligence >= 65
    ? { title: '쌓아 온 공부를 살려 전문 업무 맡기', line: '공부해 온 내용을 업무에 적용해 실력을 인정받았다.', delta: { intelligence: 1, cash: 2, wisdom: 1 } }
    : chapter?.tag === '바보이반' && stats.leadership >= 7
      ? { title: '그동안의 경험으로 모임 진행 맡기', line: '여러 번 쌓은 진행 경험 덕분에 모임을 매끄럽게 이끌었다.', delta: { leadership: 2, friends: 1 } }
      : null;
  const shownChoices = chapter?.tag === '중3'
    ? [
      ...schoolSet.high.filter(name => name !== '양정고등학교').slice(0, 2).map(name => ({ title: `${name} 지원하기`, highSchool: name, line: '', delta: { wisdom: 1 } })),
      { title: '양정고등학교 지원하기', highSchool: '양정고등학교', line: '', delta: { nerve: 1 } },
      { title: '외국어고등학교 지원하기', highSchool: '외고', line: '', delta: { intelligence: 1 } },
      { title: '과학고등학교 지원하기', highSchool: '과고', line: '', delta: { intelligence: 1 } },
    ]
    : contextualChoice ? [...baseChoices.slice(0, 4), contextualChoice] : baseChoices;
  const displayAge = step === activeChapters.length - 1 ? currentAge : chapter?.age;
  const ending = useMemo(() => {
    const entries = Object.entries(stats).filter(([key]) => key !== 'money') as [Exclude<keyof Stats, 'money'>, number][];
    const highest = entries.sort((a, b) => b[1] - a[1])[0][0];
    if (stats.leadership >= 9 && stats.friends >= 8 && stats.wisdom >= 8 && stats.nerve >= 7) {
      return ['바보이반 호카게', '친구들의 신뢰와 판단력, 끝까지 나서는 용기를 모두 인정받았다. 바보이반의 최고 자리에서 다음 모임도 투표로 정한다.'];
    }
    if (profile.direction === '사업 확장') return ['내 일을 키운 창업가', '고객과 동료를 만나며 나만의 일을 키웠다. 다음 모임의 사업 아이디어도 벌써 떠올랐다.'];
    if (profile.family === '자녀 돌봄') return ['일과 육아의 공동 작전가', '돌봄과 일을 함께 꾸리며 작은 일상의 힘을 배웠다.'];
    if (profile.direction === '재정 안정') return ['차곡차곡 자산 설계자', '주거와 저축 계획을 세우며 긴 호흡으로 삶을 설계했다.'];
    if (profile.direction === '일과 생활 균형') return ['시간을 지키는 생활인', '일과 휴식의 경계를 조정하며 내게 맞는 생활을 찾았다.'];
    if (profile.direction === '재교육') return ['다시 배우는 개척자', '새 분야에 시간을 투자하며 다음 기회를 준비했다.'];
    const titles: Record<Exclude<keyof Stats, 'money'>, [string, string]> = {
      friends: ['바보이반 인간 비타민', '통장 잔고보다 모임 단톡방이 든든한 인생. 네가 오면 다들 한 명씩 더 웃는다.'],
      cash: ['야무진 인생 설계자', '큰 한 방보다 작은 선택을 쌓았다. 모임 장소 예약 때도 예산부터 보는 타입.'],
      health: ['꾸준함의 살아있는 증거', '힘든 날에도 다시 일어나는 사람. 친구들이 네 체력 비결을 물어보지만 사실은 낮잠이다.'],
      nerve: ['인생 주인공 모드', '기회가 보이면 일단 해보는 사람. 성공담보다 웃긴 비하인드가 더 많다.'],
      wisdom: ['인생 전략가', '급할수록 한 번 더 생각했다. 친구들이 중요한 선택 앞에서 네게 먼저 연락한다.'],
      luck: ['타이밍의 달인', '뜻밖의 기회를 놓치지 않았다. 우연히 만난 행운도 네가 움직여서 찾아왔다.'],
      leadership: ['든든한 총대 담당', '필요한 순간 먼저 나서서 사람들을 모았다. 어느새 모두가 네 판단을 믿는다.'],
      intelligence: ['꾸준히 쌓은 공부 실력', '계속 배우고 준비한 힘으로 자기 길을 만들었다. 계획표는 가끔 밀렸지만 결국 해냈다.'],
    };
    return titles[highest];
  }, [stats, profile]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    void fetch('/api/life', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
      .then(async response => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || '결과 기록을 불러오지 못했습니다.');
        if (active) { setRuns(result.runs || []); setOtherRuns(result.otherRuns || []); setLastRun(result.lastRun || null); setRecordsLoaded(true); }
      })
      .catch(error => { if (active) { setSaveError(error instanceof Error ? error.message : '기록을 불러오지 못했습니다.'); setSaveStatus('error'); setRecordsLoaded(true); } });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (!token || !memberName || !started || step !== activeChapters.length || !runId.current || savedRunId.current === runId.current) return;
    const id = runId.current;
    savedRunId.current = id;
    setSaveStatus('saving');
    void fetch('/api/life', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ runId: id, birthYear, area, occupation, middleSchool: schoolSet.middle[schoolIndex], highSchool: highSchoolOverride || defaultHighSchool, university, major, csatScore, ending: ending[0], stats, scenes: activeChapters.map(item => item.title), choices: history }),
    }).then(async response => {
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || '결과를 저장하지 못했습니다.');
      setRuns(previous => [result.run, ...previous.filter(run => run.user_id !== result.run.user_id)]);
      setLastRun(result.run);
      setSaveStatus('saved');
    }).catch(error => {
      setSaveError(error instanceof Error ? error.message : '결과를 저장하지 못했습니다.');
      setSaveStatus('error');
    });
  }, [token, memberName, started, step, birthYear, area, schoolIndex, highSchoolOverride, occupation, university, major, csatScore, ending, stats, history, activeChapters]);

  const choose = (choice: Choice) => {
    const previous = stats;
    let resolvedTitle = choice.title;
    let resolvedLine = choice.line;
    let serviceAgeOffset = 0;
    if (choice.highSchool) {
      const fallback = schoolSet.high.filter(name => name !== '양정고등학교');
      const target = choice.highSchool === '외고' ? '대일외국어고등학교' : choice.highSchool === '과고' ? '한성과학고등학교' : choice.highSchool;
      const limit = choice.highSchool === '과고' ? 20 : choice.highSchool === '외고' ? 35 : 50;
      const isGeneral = schoolSet.high.includes(target) && target !== '양정고등학교';
      const accepted = isGeneral || (schoolPercentile <= limit && Math.random() < 0.5);
      const school = accepted && target !== '일반고' ? target : fallback[randomInt(0, fallback.length - 1)];
      setHighSchoolOverride(school);
      resolvedTitle = `${target} 지원 · ${accepted ? '합격' : '불합격'} · ${school} 입학`;
      resolvedLine = accepted ? `${school}에 입학합니다.` : `${target}에 떨어졌습니다. ${school}에 입학합니다.`;
    }
    if (choice.katusa) {
      const currentToeicScore = toeicScore ?? estimateToeicScore(stats);
      if (toeicScore === null) setToeicScore(currentToeicScore);
      if (currentToeicScore < 750) {
        resolvedTitle = `카투사 미선발 · TOEIC ${currentToeicScore}점 · 육군 복무`;
        resolvedLine = '자동으로 산출된 TOEIC 점수가 지원 기준에 미치지 못했다. 육군에서 복무하며 전우들과 현장 임무를 수행했다.';
      } else if (Math.random() < 0.15) {
        resolvedTitle = `카투사 선발 · TOEIC ${currentToeicScore}점`;
        resolvedLine = 'TOEIC 750점 이상 지원자 중 선발됐다. 미군 부대와 한국군 사이에서 임무를 맡으며 영어와 협업 경험을 쌓았다.';
      } else {
        resolvedTitle = `카투사 추첨 탈락 · TOEIC ${currentToeicScore}점 · 육군 복무`;
        resolvedLine = '지원 기준은 넘겼지만 제한된 선발 인원에 들지 못했다. 육군에서 복무하며 동료들과 임무를 마쳤다.';
      }
    }
    if (choice.militaryBranch) {
      const branch = choice.katusa && resolvedTitle.startsWith('카투사 선발') ? '카투사' : choice.militaryBranch;
      const postings: Record<string, string[]> = {
        육군: ['경기도 전방 보병부대', '강원도 산악부대', '충청도 지원부대'],
        공군: ['충청도 공군기지', '경기도 방공부대', '경상도 비행단'],
        해군: ['진해 해군기지', '부산 함대 소속 부대', '동해 해군기지'],
        해병대: ['포항 해병부대', '김포 해병부대', '서해 도서부대'],
        카투사: ['평택 미군기지', '대구 미군기지', '동두천 지역 부대'],
      };
      const posting = postings[branch][randomInt(0, postings[branch].length - 1)];
      const months = branch === '공군' ? 21 : branch === '해군' ? 20 : 18;
      serviceAgeOffset = 0;
      resolvedTitle = `${resolvedTitle} · ${posting} · ${months}개월`;
      resolvedLine = `${choice.katusa ? `TOEIC ${toeicScore}점. ${resolvedLine} ` : ''}${posting}에 배치됐다. ${months}개월의 군 생활이 시작된다.`;
      const serviceChapter: Chapter = {
        age: (chapter?.age ?? 22) + 1, tag: '군 생활', title: `${posting}에서 보내는 군 생활`,
        story: `자대에 적응한 뒤 ${branch} 생활을 이어간다. 남은 복무 기간에 무엇을 해볼까?`,
        choices: [
          { title: '동기들과 운동하며 체력 기르기', line: '꾸준히 운동하고 전역 날을 맞았다.', delta: { health: 2, friends: 1 } },
          { title: '개인 정비 시간에 공부하기', line: '전역 후 복학할 준비를 마쳤다.', delta: { intelligence: 2, wisdom: 1 } },
          { title: '동료들과 맡은 일 챙기기', line: '동료의 신뢰를 얻고 복무를 마쳤다.', delta: { leadership: 2, friends: 1 } },
        ],
      };
      const returnChapter: Chapter = {
        age: (chapter?.age ?? 22) + Math.ceil(months / 12), tag: '복학', title: '전역 후 대학 복학',
        story: `${months}개월의 복무를 마치고 학교로 돌아왔다. 남은 학업과 진로를 준비한다.`,
        choices: [
          { title: '전공 수업과 복학 준비에 집중하기', line: '수업에 적응하고 졸업 준비를 마쳤다.', delta: { intelligence: 2, wisdom: 1 } },
          { title: '동기들과 스터디 만들기', line: '새 동기들과 공부하며 졸업을 준비했다.', delta: { friends: 2, intelligence: 1 } },
          { title: '취업 준비를 병행하기', line: '진로를 준비하며 마지막 학기를 마쳤다.', delta: { nerve: 2, wisdom: 1 } },
        ],
      };
      if (educationPath === '직업교육') {
        returnChapter.title = '복무 후 현장으로 복귀';
        returnChapter.tag = '현장 복귀';
        returnChapter.story = '전역 후 직업교육에서 익힌 기술을 살려 일자리와 실습 기회를 알아본다.';
        returnChapter.choices = [
          { title: '현장 실습에 지원하기', line: '실무를 배우며 첫 경력을 준비했다.', delta: { intelligence: 2, health: -1 } },
          { title: '기술 자격을 준비하기', line: '자격 준비로 진로 선택의 폭이 넓어졌다.', delta: { wisdom: 2, cash: -1 } },
          { title: '일하며 기술을 익히기', line: '현장에서 동료와 함께 기술을 익혔다.', delta: { friends: 1, nerve: 1 } },
        ];
      }
      setActiveChapters(route => {
        const updated = route.map((item, index) => index > step ? { ...item, age: item.age + Math.max(0, Math.ceil(months / 12) - 2) } : item);
        updated.splice(step + 1, 0, serviceChapter, returnChapter);
        return updated;
      });
    }
    const nextStats: Stats = {
      cash: clampStat(previous.cash + (choice.delta.cash || 0)),
      money: Math.max(0, previous.money + (choice.delta.cash || 0) * cashRateAtAge(chapter?.age || 0)),
      health: clampStat(previous.health + (choice.delta.health || 0)),
      friends: clampStat(previous.friends + (choice.delta.friends || 0)),
      nerve: clampStat(previous.nerve + (choice.delta.nerve || 0)),
      wisdom: clampStat(previous.wisdom + (choice.delta.wisdom || 0)),
      luck: clampStat(previous.luck + (choice.delta.luck || 0)),
      leadership: clampStat(previous.leadership + (choice.delta.leadership || 0)),
      intelligence: Math.max(0, Math.min(100, previous.intelligence + (choice.retake ? randomInt(-6, 2) : (choice.delta.intelligence || 0)))),
    };
    if (choice.occupation && !choice.update) nextStats.money += randomInt(5, 20) * 1_000_000;
    if (choice.update || choice.milestone) {
      setProfile(previous => ({
        ...previous, ...choice.update,
        milestones: choice.milestone ? [...previous.milestones, choice.milestone] : previous.milestones,
      }));
    }
    setStats(nextStats);
    if (activeChapters[step + 1]?.tag === '중3') setSchoolPercentile(Math.max(1, Math.min(100, 85 - nextStats.intelligence * 0.65 + randomInt(-15, 15))));
    const nextAptitude = choice.retake ? Math.min(10, aptitudeRoll + randomInt(1, 4)) : aptitudeRoll;
    const nextCsatScore = estimateCsatScore(nextStats.intelligence, nextAptitude);
    setAptitudeRoll(nextAptitude);
    if (chapter?.tag === '고2') setPreviousCsat(nextCsatScore);
    if (chapter?.tag === '고3' || choice.retake) {
      const before = choice.retake ? csatScore : previousCsat;
      const difference = before === null ? null : nextCsatScore - before;
      setCsatComparison(difference === null ? `수능 평균 백분위 ${nextCsatScore}점입니다.` : difference > 0
        ? `이전 ${before}점에서 ${difference}점 올랐습니다. 이번 수능은 ${nextCsatScore}점입니다.`
        : difference < 0 ? `이전 ${before}점보다 ${-difference}점 낮은 ${nextCsatScore}점입니다.`
        : `이전과 같은 ${nextCsatScore}점입니다.`);
      setCsatScore(nextCsatScore);
    }
    setHistory(previous => [...previous, resolvedTitle]);
    setLastLine(choice.highSchool || choice.katusa || choice.militaryBranch
      ? resolvedLine
      : `${choice.title}을 선택했습니다. ${resolvedLine}`);
    if (chapter && !choice.chain && !choice.retake && !choice.militaryBranch && chapter.tag !== '연쇄 이벤트' && chapter.tag !== '바보이반' && !choice.update && consequenceCount.current < 2) {
      const followUp = consequenceChapter(choice, chapter.age, nextStats);
      if (followUp && Math.random() < 0.45) {
        consequenceCount.current += 1;
        setActiveChapters(route => {
          const updated = [...route];
          const insertion = route.findIndex((item, index) => index > step && item.age >= followUp.age);
          updated.splice(insertion < 0 ? updated.length - 1 : insertion, 0, followUp);
          return updated;
        });
      }
    }
    if (choice.militaryBranch && serviceAgeOffset) {
      setActiveChapters(route => route.map((item, index) => index > step ? { ...item, age: item.age + serviceAgeOffset } : item));
    }
    if (choice.chain && chainChapters[choice.chain]) {
      const original = chainChapters[choice.chain];
      const followUp = { ...original, age: Math.max((chapter?.age ?? 0) + 1, original.age) };
      setActiveChapters(route => {
        const insertion = route.findIndex((item, index) => index > step && item.age >= followUp.age);
        const updated = [...route];
        updated.splice(insertion < 0 ? updated.length - 1 : insertion, 0, followUp);
        return updated;
      });
    }
    if (choice.alternative) { setEducationPath(choice.alternative); setUniversity(''); setMajor(choice.alternative); }
    if (choice.occupation) setOccupation(choice.occupation);
    if (choice.university) { setUniversity(choice.university); setMajor(choice.major || ''); setEducationPath('대학'); }
    if (chapter?.tag === '이세계 이벤트') {
      setActiveChapters(route => route.map((item, index) => index > step ? fantasyChapter(item, index === route.length - 1) : item));
    }
    if (choice.retake) {
      const retakeAge = (chapter?.age ?? 20) + 1;
      const retakeChapter: Chapter = {
        age: retakeAge,
        title: `${retakeAge}세, 다시 본 수능 성적표`,
        tag: '재수 후 대학 진학',
        story: `한 번 더 준비해 ${retakeAge}세에 다시 수능을 봤다. ${retakeAge < 29 ? '이번 점수로 대학에 갈지, 다시 도전할지 결정한다.' : '만 29세에 받은 이번 성적표로 대학 진학을 결정한다.'}`,
        choices: universityChoices(nextCsatScore, retakeAge < 29),
      };
      setActiveChapters(route => { const updated = route.map((item, index) => index > step ? { ...item, age: item.age + 1 } : item); updated.splice(step + 1, 0, retakeChapter); return updated; });
    }
    setStep(previous => previous + 1);
  };
  const begin = () => {
    consequenceCount.current = 0;
    const bornStats = makeInitialStats();
    const bornAptitude = randomInt(-4, 4);
    const nextBirthYear = Math.random() < 0.5 ? 1996 : 1997;
    setActiveChapters(makeChapters(2026 - nextBirthYear));
    setProfile(emptyProfile());
    setEducationPath('');
    setToeicScore(null);
    setPreviousCsat(null);
    setCsatComparison('');
    setHighSchoolOverride('');
    setSchoolPercentile(Math.max(1, Math.min(100, 85 - bornStats.intelligence * 0.65 + randomInt(-15, 15))));
    setBirthYear(nextBirthYear);
    setArea((['양천구', '구로구', '강서구'] as const)[Math.floor(Math.random() * 3)]);
    setSchoolIndex(Math.floor(Math.random() * 3));
    setStarted(true); setStep(0); setStats(bornStats); setAptitudeRoll(bornAptitude); setCsatScore(estimateCsatScore(bornStats.intelligence, bornAptitude)); setHistory([]); setLastLine(''); setOccupation(''); setUniversity(''); setMajor(''); setSaveStatus('idle'); setSaveError('');
    runId.current = crypto.randomUUID();
  };
  const restart = () => { setStarted(false); setStep(0); setStats(makeInitialStats()); setHistory([]); setLastLine(''); setSaveStatus('idle'); };
  const resultBreakdown = [
    { Icon: Wallet, label: '통장', value: formatKrw(stats.money), detail: '선택과 직업 경로를 거쳐 마지막에 남은 실제 잔액.' },
    { Icon: Heart, label: '체력 나이', value: `${fitnessAge(currentAge, stats.health)}세`, detail: fitnessDescription(currentAge, stats.health) },
    { Icon: Users, label: '인연', value: `${stats.friends}/10`, detail: scoreExplanation('인연', stats.friends) },
    { Icon: Shield, label: '배짱', value: `${stats.nerve}/10`, detail: scoreExplanation('배짱', stats.nerve) },
    { Icon: Brain, label: '지능', value: `${stats.intelligence}/100`, detail: `${scoreExplanation('지능', stats.intelligence)} 수능 평균 백분위 ${csatScore}, 예상 ${csatGrade(csatScore)}등급.` },
    { Icon: Brain, label: '지혜', value: `${stats.wisdom}/10`, detail: scoreExplanation('지혜', stats.wisdom) },
    { Icon: Sparkles, label: '운', value: `${stats.luck}/10`, detail: scoreExplanation('운', stats.luck) },
    { Icon: Crown, label: '리더십', value: `${stats.leadership}/10`, detail: scoreExplanation('리더십', stats.leadership) },
  ];

  return <main className="min-h-screen bg-[#080808] px-4 py-6 text-white sm:px-8 sm:py-10">
    <div className="mx-auto max-w-5xl">
      <button onClick={onBack} className="text-sm font-bold text-gray-400 hover:text-white">← 허브로 돌아가기</button>
      <header className="mb-8 mt-8 flex flex-col items-center text-center">
        <DiamondLogo className="mb-6 h-12 w-32" />
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-2 text-xs font-bold text-brand"><Sparkles size={15} /> BABANBAM LIFE SIMULATOR</div>
        <h1 className="text-4xl font-black italic tracking-tight sm:text-6xl">인생 <span className="text-brand">시나리오</span></h1>
      </header>

      {!memberName || !token ? <section className="mx-auto max-w-md rounded-[2rem] border border-white/10 bg-white/[0.035] p-8 text-center"><p className="text-lg font-black">회원 로그인 후 시작할 수 있습니다.</p><button onClick={onLogin} className="mt-5 rounded-xl bg-brand px-6 py-3 font-black">로그인 / 가입</button></section> : !started ? <section className="mx-auto max-w-md text-center">
        <div className="relative mx-auto grid aspect-[4/4.5] max-h-[420px] place-items-center overflow-hidden rounded-[2.5rem] border border-brand/25 bg-[radial-gradient(ellipse_at_50%_35%,rgba(252,110,34,0.25),transparent_55%),linear-gradient(150deg,#25211f,#0c0c0c_70%)] shadow-[0_20px_80px_rgba(252,110,34,0.09)]">
          {avatarUrl && !avatarFailed ? <img src={avatarUrl} alt="" onError={() => setAvatarFailed(true)} className="absolute inset-0 h-full w-full object-cover" /> : <><div className="absolute bottom-[-18%] h-[62%] w-[72%] rounded-t-[48%] bg-gradient-to-b from-neutral-600 to-neutral-950" /><div className="absolute top-[20%] h-[35%] w-[35%] rounded-full border border-white/10 bg-gradient-to-br from-neutral-300 via-neutral-500 to-neutral-800 shadow-xl" /></>}
          <div className="absolute inset-x-0 bottom-7 z-10"><div className="text-2xl font-black drop-shadow sm:text-3xl">{memberName}</div></div>
        </div>
        {lastRun && <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-left"><p className="text-[10px] font-black uppercase tracking-[0.2em] text-brand">지난 인생</p><div className="mt-2 flex flex-wrap items-baseline justify-between gap-2"><strong className="text-lg">{lastRun.ending}</strong><span className="text-xs text-gray-500">{lastRun.birth_year}년생 · {lastRun.area}</span></div><p className="mt-1 text-xs text-gray-400">{lastRun.university || '대학 정보 없음'} {lastRun.major || ''} · {lastRun.occupation || '직업 없이 지냄'}</p><div className="mt-2 text-xs text-gray-500">수능 평균 백분위 {lastRun.csat_score ?? '기록 없음'}</div><div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-gray-500"><span>통장 {formatKrw(lastRun.stats.money ?? 0)}</span><span>체력 나이 {fitnessAge(2026 - lastRun.birth_year, lastRun.stats.health)}세</span><span>인연 {lastRun.stats.friends}</span><span>지능 {lastRun.stats.intelligence ?? 0}/100</span><span>리더십 {lastRun.stats.leadership ?? 0}</span></div></div>}
        <button onClick={begin} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-4 font-black">새 인생 시작 <ArrowRight size={18} /></button>
        <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.025] p-4 text-left">
          <h3 className="mb-3 text-sm font-black">전체 회원의 지난 인생</h3>
          {topRuns.length > 0 && <div className="mb-4 rounded-xl border border-amber-300/20 bg-amber-300/[0.06] p-3"><h4 className="mb-2 text-xs font-black text-amber-200">종합 점수 TOP 3</h4><ol className="grid gap-2 sm:grid-cols-3">{topRuns.map((run, index) => <li key={`top-${run.id}`} className="rounded-lg bg-black/20 p-3"><div className="flex items-center justify-between"><strong className="text-sm">{index + 1}위 · {run.player_name}</strong><span className="font-mono text-xs text-amber-200">{overallScore(run.stats)}점</span></div><p className="mt-1 text-[11px] text-gray-500">{run.occupation || '직업 없이 지냄'}</p></li>)}</ol></div>}
          {otherRuns.length ? <div className="space-y-2 sm:max-h-96 sm:overflow-y-auto">{otherRuns.map(run => <details key={run.id} className="rounded-xl border border-white/10 bg-black/20">
            <summary className="cursor-pointer list-none px-3 py-3"><strong>{run.player_name}</strong><div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-300"><span>직업 {run.occupation || '직업 없이 지냄'}</span><span>돈 {formatKrw(run.stats.money ?? 0)}</span><span>지능 {run.stats.intelligence ?? 0}/100</span></div></summary>
            <div className="border-t border-white/10 px-3 py-3 text-xs text-gray-400">
              <p className="font-bold text-gray-200">{run.ending} · 종합 점수 {overallScore(run.stats)}점</p><p className="mt-1">{run.birth_year}년생 · {run.area} · 전공 {run.major || '기록 없음'} · 수능 평균 백분위 {run.csat_score ?? '기록 없음'}</p>
              <SavedScoreBreakdown stats={run.stats} csatScore={run.csat_score} age={2026 - run.birth_year} />
              <p className="mb-2 mt-4 text-[10px] font-black text-gray-500">인생 경로와 선택</p>
              <ol className="grid gap-2 sm:grid-cols-2">{run.scenes.map((scene, index) => <li key={`${run.id}-path-${index}`} className="rounded-lg bg-black/20 p-2 text-[11px]"><strong className="text-gray-300">{String(index + 1).padStart(2, '0')} · {scene}</strong><p className="mt-1 leading-4 text-gray-500">선택 · {run.choices[index] || '기록 없음'}</p></li>)}</ol>
            </div>
          </details>)}</div> : <p className="text-xs text-gray-500">아직 저장된 회원 기록이 없습니다.</p>}
        </div>
      </section> : step < activeChapters.length ? <section className="mx-auto max-w-4xl">
        <div className="mb-4 flex items-center justify-between text-xs font-bold text-gray-500"><span>{String(step + 1).padStart(2, '0')} / {activeChapters.length} 챕터</span><span>{birthYear + displayAge!}년 · {displayAge}세</span></div>
        <div className="mb-5 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${(step / activeChapters.length) * 100}%` }} /></div>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
          <article className="rounded-[2rem] border border-white/10 bg-gradient-to-br from-neutral-900 to-neutral-950 p-5 sm:p-8">
            <div className="mb-5 flex items-center gap-3"><div className="relative h-12 w-12 overflow-hidden rounded-2xl border border-brand/20 bg-gradient-to-br from-neutral-700 to-neutral-950">{avatarUrl && !avatarFailed ? <img src={avatarUrl} alt="" onError={() => setAvatarFailed(true)} className="h-full w-full object-cover" /> : <><span className="absolute left-1/2 top-2 h-4 w-4 -translate-x-1/2 rounded-full bg-neutral-300" /><span className="absolute -bottom-3 left-1/2 h-8 w-8 -translate-x-1/2 rounded-t-full bg-neutral-500" /></>}</div><span className="text-sm font-black">{memberName}</span></div>
            <span className="rounded-full bg-brand/15 px-3 py-1.5 text-xs font-black text-brand">{chapter.tag}</span>
            <h2 className="mt-5 text-3xl font-black leading-tight sm:text-4xl">{chapter.title}</h2>
            {lastLine && <p role="status" className="mt-4 rounded-xl border border-brand/25 bg-brand/10 p-4 text-sm leading-6 text-gray-200">{lastLine}</p>}
            {schoolForStep && <p className="mt-3 flex items-center gap-2 text-sm font-bold text-orange-200"><GraduationCap size={17} />{schoolForStep} 입학</p>}
            {universityStep && <div className="mt-3 rounded-xl border border-violet-400/15 bg-violet-400/5 p-3"><p className="flex items-center gap-2 text-sm font-bold text-violet-200"><GraduationCap size={17} />수능 평균 백분위 {csatScore} · {csatGrade(csatScore)}등급</p><p className="mt-1 text-sm text-gray-300">{csatComparison}</p></div>}
            {chapter.tag === '군 복무' && <p className="mt-3 flex items-center gap-2 text-sm font-bold text-orange-200"><Shield size={17} />복무할 군을 선택하세요.</p>}
            <p className="mt-6 max-w-2xl text-base leading-8 text-gray-300">{adultStory(chapter.tag, profile) || chapter.story}</p>
            <div className="mt-8 grid gap-3">
              {shownChoices.map((choice, index) => <button key={choice.title} onClick={() => choose(choice)} className="group min-h-16 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-left transition hover:border-brand/50 hover:bg-brand/[0.06] sm:p-5">
                <span className="flex min-w-0 items-center gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10 font-mono text-xs font-black text-brand">0{index + 1}</span><strong className="min-w-0 flex-1 break-keep text-base leading-snug sm:text-lg">{choice.title}</strong><ArrowRight className="shrink-0 text-gray-600 transition group-hover:translate-x-1 group-hover:text-brand" size={18} /></span>
              </button>)}
            </div>
          </article>
          <aside className="h-fit rounded-[1.5rem] border border-white/10 bg-neutral-900/80 p-5">
            <div className="flex items-center justify-between"><h3 className="font-black">인생 현황</h3><span className="text-xs text-gray-500">{currentAge}세 예정</span></div>
            {profile.career && <div className="mt-4 rounded-xl border border-brand/20 bg-brand/5 p-3 text-xs leading-6 text-gray-300">
              <p className="font-black text-brand">지금까지의 삶</p>
              <p>{[profile.career, profile.housing, profile.relationship, profile.family, profile.direction].filter(Boolean).join(' · ')}</p>
              <p className="mt-1 text-gray-400">{profile.milestones.slice(-2).join(' / ')}</p>
            </div>}
            <div className="mt-5 space-y-4">{[[Wallet, '통장', 'cash', 'text-amber-300'], [Heart, '체력', 'health', 'text-rose-300'], [Users, '인연', 'friends', 'text-sky-300'], [Shield, '배짱', 'nerve', 'text-emerald-300'], [Brain, '지능', 'intelligence', 'text-violet-300'], [Brain, '지혜', 'wisdom', 'text-indigo-300'], [Sparkles, '운', 'luck', 'text-cyan-300'], [Crown, '리더십', 'leadership', 'text-orange-300']].map(([Icon, label, key, color]) => <div key={String(key)}><div className="mb-1.5 flex items-center justify-between text-xs"><span className={`flex items-center gap-2 font-bold ${String(color)}`}><Icon size={15} />{String(label)}</span><span className="font-mono text-gray-400">{key === 'cash' ? formatKrw(stats.money) : key === 'health' ? `${fitnessAge(currentAge, stats.health)}세` : `${stats[key as keyof Stats]}${key === 'intelligence' ? '/100' : '/10'}`}</span></div>{key !== 'cash' && key !== 'health' && <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full bg-current ${String(color)} transition-all`} style={{ width: `${stats[key as keyof Stats] * (key === 'intelligence' ? 1 : 10)}%` }} /></div>}</div>)}</div>
          </aside>
        </div>
      </section> : <section className="mx-auto max-w-3xl rounded-[2rem] border border-brand/20 bg-gradient-to-br from-brand/10 via-neutral-900 to-neutral-950 p-6 text-center sm:p-10">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand/15 text-brand"><Sparkles size={30} /></div>
        <p className="mt-5 text-xs font-black uppercase tracking-[0.3em] text-brand">YOUR 2026 ENDING · {currentAge} YEARS OLD</p>
        <h2 className="mt-3 text-3xl font-black sm:text-5xl">{ending[0]}</h2>
        <p className="mt-3 text-sm font-bold text-amber-200">{university} {major} · {occupation || '직업 없이 지냄'}</p>
        <p className="mt-2 text-xs text-gray-400">수능 평균 백분위 {csatScore} · {csatGrade(csatScore)}등급</p>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-gray-300">{ending[1]}</p>
        {!!profile.milestones.length && <div className="mx-auto mt-6 max-w-xl rounded-2xl border border-brand/20 bg-black/20 p-4 text-left">
          <h3 className="font-black text-brand">나의 인생 연표</h3>
          <ol className="mt-3 space-y-2 text-sm text-gray-300">{profile.milestones.map((item, index) => <li key={index}>{String(index + 1).padStart(2, '0')} · {item}</li>)}</ol>
          <p className="mt-3 text-xs text-gray-400">{[profile.career, profile.housing, profile.relationship, profile.family, profile.direction].filter(Boolean).join(' · ')}</p>
        </div>}
        <div className="mx-auto mt-7 grid max-w-4xl gap-3 text-left sm:grid-cols-2">{resultBreakdown.map(({ Icon, label, value, detail }) => <div key={label} className="rounded-xl border border-white/10 bg-black/20 p-4"><div className="flex items-center gap-2 text-brand"><Icon size={18} /><span className="text-xs font-black">{label}</span></div><strong className="mt-2 block text-xl">{value}</strong><p className="mt-1 text-xs leading-5 text-gray-400">{detail}</p></div>)}</div>
        <p role="status" className={`mt-4 text-sm ${saveStatus === 'error' ? 'text-rose-300' : 'text-emerald-300'}`}>{saveStatus === 'saving' ? '결과를 기록하고 있습니다…' : saveStatus === 'saved' ? '결과를 기록했습니다.' : saveStatus === 'error' ? saveError || '결과를 저장하지 못했습니다.' : ''}</p>
        <button onClick={restart} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 font-black"><RotateCcw size={17} /> 다시 살아보기</button>
        <section className="mt-10 text-left">
          <div className="mb-3 flex items-end justify-between"><div><p className="text-[10px] font-black uppercase tracking-[0.25em] text-brand">Babanbam Records</p><h3 className="mt-1 text-xl font-black">회원별 인생 결과</h3></div><span className="text-xs text-gray-500">회원 {runs.length}명</span></div>
          <div className="space-y-2">{runs.map(run => <details key={run.id} className="group rounded-xl border border-white/10 bg-black/20">
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 px-4 py-3 sm:gap-4"><strong className="min-w-20">{run.player_name}</strong><span className="text-xs text-gray-400">{run.birth_year}년생 · {2026 - run.birth_year}세 · {run.area}</span><span className="ml-auto text-sm font-bold text-brand">{run.ending}</span><time className="w-full text-right text-[10px] text-gray-600 sm:w-auto">{new Date(run.created_at).toLocaleDateString('ko-KR')}</time></summary>
            <div className="border-t border-white/10 px-4 py-3"><p className="mb-2 text-xs font-bold text-amber-200">{run.university || '대학 정보 없음'} {run.major || ''} · {run.occupation || '직업 없이 지냄'} · 수능 {run.csat_score ?? '기록 없음'}</p><div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-300"><span>통장 {formatKrw(run.stats.money ?? 0)}</span><span>체력 나이 {fitnessAge(2026 - run.birth_year, run.stats.health)}세</span><span>인연 {run.stats.friends}/10</span><span>배짱 {run.stats.nerve}/10</span><span>지능 {run.stats.intelligence ?? 0}/100</span><span>지혜 {run.stats.wisdom ?? 0}/10</span><span>운 {run.stats.luck ?? 0}/10</span><span>리더십 {run.stats.leadership ?? 0}/10</span></div><SavedScoreBreakdown stats={run.stats} csatScore={run.csat_score} age={2026 - run.birth_year} /><p className="mb-2 mt-3 text-[10px] font-black text-gray-600">이번에 펼쳐진 이야기</p><ol className="grid gap-1 sm:grid-cols-2">{run.scenes.map((scene, index) => <li key={`${run.id}-scene-${index}`} className="text-xs text-gray-500"><span className="mr-2 font-mono text-brand">{String(index + 1).padStart(2, '0')}</span>{scene}</li>)}</ol><p className="mb-2 mt-3 text-[10px] font-black text-gray-600">선택 기록</p><ol className="grid gap-1 sm:grid-cols-2">{run.choices.map((choice, index) => <li key={`${run.id}-${index}`} className="text-xs text-gray-500"><span className="mr-2 font-mono text-brand">{String(index + 1).padStart(2, '0')}</span>{choice}</li>)}</ol></div>
          </details>)}{!runs.length && saveStatus !== 'error' && <p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-gray-500">아직 기록이 없습니다. 첫 플레이를 완료하면 여기에 결과가 쌓입니다.</p>}</div>
        </section>
      </section>}
    </div>
  </main>;
}
