import type { } from 'react';

export type LifeProfile = {
  career: string;
  employment: string;
  jobChanges: number;
  housing: string;
  relationship: string;
  family: string;
  direction: string;
  milestones: string[];
};

export type LifeDecision = {
  title: string;
  line: string;
  delta: Partial<Record<'cash' | 'health' | 'friends' | 'nerve' | 'wisdom' | 'luck' | 'leadership' | 'intelligence', number>>;
  occupation?: string;
  update?: Partial<Omit<LifeProfile, 'milestones'>>;
  milestone?: string;
};

export const emptyProfile = (): LifeProfile => ({
  career: '', employment: '', jobChanges: 0, housing: '', relationship: '', family: '', direction: '', milestones: [],
});

const option = (title: string, line: string, delta: LifeDecision['delta'], update?: LifeDecision['update'], milestone?: string, occupation?: string): LifeDecision =>
  ({ title, line, delta, update, milestone, occupation });

export const adultChapters = [
  { age: 25, tag: '성인 진로', title: '졸업 후, 첫 일의 문턱', story: '졸업과 전역을 지나 이제 생활비를 직접 마련할 때다. 지원할 곳과 준비 기간을 정해야 한다.', choices: [] },
  { age: 27, tag: '주거', title: '어디에서 어떻게 살까', story: '출퇴근 시간과 보증금을 계산해 보니 집을 고르는 일도 진로만큼 어렵다.', choices: [] },
  { age: 29, tag: '관계', title: '가까운 사람과의 거리', story: '일상이 달라지면서 관계에 쓰는 시간도 달라졌다. 앞으로의 생활을 누구와 어떻게 나눌까?', choices: [] },
  { age: 31, tag: '커리어', title: '경력의 갈림길', story: '지금까지 쌓은 경험을 바탕으로 다음 몇 년의 일과 생활을 결정할 때다.', choices: [] },
  { age: 33, tag: '가족과 생활', title: '생활의 우선순위', story: '가족과 주변 사람의 사정이 내 일정에도 영향을 준다. 지금 가장 필요한 선택은 무엇일까?', choices: [] },
  { age: 34, tag: '생활의 변수', title: '예상하지 못한 생활의 변화', story: '계획에 없던 일이 생겼다. 지금까지 선택해 온 생활 방식에 맞춰 대응해야 한다.', choices: [] },
  { age: 35, tag: '인생의 방향', title: '내가 남길 것', story: '돈과 시간, 관계를 모두 원하는 만큼 챙기기는 어렵다. 지금의 삶에서 무엇을 더 키울까?', choices: [] },
  { age: 36, tag: '바보이반', title: '2026년, 바보이반 합류', story: '지나온 길을 안고 모임에 왔다. 올해 어떤 멤버로 기억되고 싶을까?', choices: [
    option('모임 일정을 직접 잡기', '서로 다른 일정을 맞춰 다음 모임을 잡았다.', { leadership: 2, friends: 1, health: -1 }),
    option('오랜 친구의 안부 챙기기', '한동안 못 본 친구와 다시 가까워졌다.', { friends: 2, wisdom: 1 }),
    option('새로운 모임 활동 제안하기', '모두 함께할 새로운 활동을 찾았다.', { nerve: 2, friends: 1, cash: -1 }),
  ] },
];

export function adultChoices(tag: string, p: LifeProfile, major = ''): LifeDecision[] | null {
  switch (tag) {
    case '취업 준비 사건':
      if (p.employment === '재직' || p.employment === '독립') return [
        option('일을 유지하며 다음 채용 준비하기', '현재 일을 이어가면서 이력서와 포트폴리오를 정리했다.', { intelligence: 2, health: -1 }, {}, '재직 중 이직 준비'),
        option('준비보다 지금 일에 집중하기', '현재 맡은 일에 집중하며 경력을 쌓았다.', { wisdom: 1, cash: 1 }, {}, '현직 집중'),
        option('잠시 일을 멈추고 재교육 받기', '수입을 줄이고 새로운 분야를 준비한다.', { intelligence: 2, cash: -2 }, { career: '취업 준비', employment: '준비' }, '재취업 준비', '취업 준비생'),
      ];
      return [
        option('취업 준비를 더 이어가기', '지원 결과를 돌아보고 다음 채용을 준비한다.', { intelligence: 2, cash: -1, health: -1 }, { career: '취업 준비', employment: '준비' }, '취업 준비', '취업 준비생'),
        option('준비한 곳에 바로 지원하기', '면접을 통과해 첫 출근 일정을 잡았다.', { nerve: 1, cash: 1 }, { career: '기업', employment: '재직' }, '기업 취업', '기업 사원'),
        option('직업교육과 실습에 집중하기', '현장 기술을 익히며 다음 지원을 준비했다.', { intelligence: 2, wisdom: 1, cash: -1 }, { career: '취업 준비', employment: '준비' }, '직업교육', '취업 준비생'),
      ];
    case '이직 사건':
      if (p.employment === '재직') return [
        option('제안받은 회사로 이직하기', '조건을 협의하고 경력직으로 새 회사에 합류했다.', { cash: 2, nerve: 1, health: -1 }, { career: '경력직', employment: '재직', jobChanges: p.jobChanges + 1 }, '이직', '경력직 사원'),
        option('현 직장의 조건을 다시 협의하기', '현재 자리에서 업무와 보상 조건을 조율했다.', { wisdom: 2, cash: 1 }, {}, '현직 유지'),
        option('퇴사하고 다음 기회 준비하기', '잠시 쉬면서 다음 채용을 준비한다.', { cash: -2, health: 1 }, { career: '취업 준비', employment: '준비' }, '퇴사 후 취업 준비', '취업 준비생'),
      ];
      if (p.employment === '독립') return [
        option('새 계약을 맺고 독립 근무 이어가기', '더 긴 계약을 맺어 일의 흐름을 안정시켰다.', { cash: 1, wisdom: 1 }, {}, '새 계약'),
        option('기업 경력직에 지원하기', '독립 근무 경험을 살려 회사에 합류했다.', { cash: 1, nerve: 2 }, { career: '경력직', employment: '재직', jobChanges: p.jobChanges + 1 }, '기업으로 전환', '경력직 사원'),
      ];
      return adultChoices('취업 준비 사건', p, major);
    case '취업 사건':
      if (p.employment === '재직' || p.employment === '독립') return [
        option('새 채용 제안을 검토하며 현직 유지', '현재 일의 장점을 살펴보고 계속 일하기로 했다.', { wisdom: 2, cash: 1 }, {}, '현직 유지'),
        option('새 직장에 지원하기', '새 채용 기회를 잡아 일하는 곳을 옮겼다.', { cash: 2, nerve: 1, health: -1 }, { career: '경력직', employment: '재직', jobChanges: p.jobChanges + 1 }, '이직', '경력직 사원'),
      ];
    case '직업 사건':
    case '성인 진로': return p.employment === '재직' || p.employment === '독립' ? [
      option('현재 직장에 남아 경력 쌓기', '익숙한 자리에서 경험을 더 쌓았다.', { intelligence: 1, wisdom: 1, cash: 1 }, {}, '현직 유지'),
      option('다른 회사로 이직하기', '면접과 조건 협의를 거쳐 새 직장으로 옮겼다.', { cash: 2, nerve: 1, health: -1 }, { career: '경력직', employment: '재직', jobChanges: p.jobChanges + 1 }, '이직', '경력직 사원'),
      option('퇴사 후 다시 취업 준비하기', '잠시 수입을 줄이고 다음 기회를 준비한다.', { cash: -2, health: 1, wisdom: 1 }, { employment: '준비', career: '취업 준비' }, '퇴사 후 취업 준비', '취업 준비생'),
      option('독립해서 일하기', '고객을 직접 구하며 독립적인 일을 시작했다.', { nerve: 2, cash: -1 }, { career: '프리랜서', employment: '독립', jobChanges: p.jobChanges + 1 }, '독립 근무 전환', '프리랜서'),
    ] : [
      option('취업 준비를 더 이어가기', '지원 결과를 돌아보고 다음 채용을 준비한다.', { intelligence: 2, cash: -1, health: -1 }, { career: '취업 준비', employment: '준비' }, '취업 준비', '취업 준비생'),
      ...(major && major !== '직업교육' ? [
        option('전공 연계 직무에 입사하기', `${major} 관련 직무에 합격해 첫 출근을 했다.`, { intelligence: 1, cash: 2, health: -1 }, { career: '전공 직무', employment: '재직' }, '전공 연계 취업', `${major} 관련 실무자`),
      ] : []),
      option('기업에 입사하기', '채용 전형을 통과해 첫 직장에 들어갔다.', { cash: 2, nerve: 1, health: -1 }, { career: '기업', employment: '재직' }, '기업 취업', '기업 사원'),
      option('공공기관에 입직하기', '준비한 전형을 통과해 공공기관에서 일을 시작했다.', { cash: 1, wisdom: 2, health: -1 }, { career: '공공기관', employment: '재직' }, '공공기관 입직', '공공기관 직원'),
      option('작은 회사에서 실무 시작하기', '작은 팀에서 여러 업무를 맡으며 경력을 시작했다.', { cash: 1, leadership: 1, intelligence: 1 }, { career: '중소기업', employment: '재직' }, '실무 중심 취업', '중소기업 실무자'),
      option('프리랜서로 첫 계약 맺기', '첫 고객을 만나 독립적으로 일하기 시작했다.', { nerve: 2, cash: -1 }, { career: '프리랜서', employment: '독립' }, '첫 외주 수주', '프리랜서'),
      option('작은 사업 시작하기', '초기 비용을 들여 첫 고객을 찾았다.', { nerve: 2, cash: -2, leadership: 1 }, { career: '창업', employment: '독립' }, '첫 사업 시작', '창업가'),
    ];
    case '주거': return [
      option('가족과 살며 종잣돈 모으기', '주거비를 아끼고 가족과 생활 규칙을 맞췄다.', { cash: 2, wisdom: 1 }, { housing: '가족 동거' }, '가족과 동거'),
      option('직장 근처 원룸 월세 구하기', '통근은 편해졌고 월세를 예산에 넣었다.', { cash: -2, health: 2 }, { housing: '월세 원룸' }, '독립 생활'),
      option('친구와 집을 나눠 쓰기', '비용을 나누고 공동생활 규칙을 정했다.', { cash: 1, friends: 1, wisdom: 1 }, { housing: '공동 거주' }, '공동 거주'),
      option('보증금과 대출을 비교해 전세 구하기', '보증금 마련과 이자 부담을 감수해 집을 구했다.', { cash: -1, wisdom: 2 }, { housing: '전세' }, '전세 계약'),
      ...(p.career === '프리랜서' || p.career === '창업' ? [option('작업실 겸 거주 공간 마련', '일과 생활을 한곳에 모으고 비용을 줄일 방법을 찾았다.', { cash: -2, nerve: 1, intelligence: 1 }, { housing: '작업실 겸 주거' }, '작업 공간 마련')] : []),
    ];
    case '관계': return [
      option('연인과 관계를 진지하게 이어가기', '서로의 생활과 미래에 대해 대화하기 시작했다.', { friends: 2, cash: -1 }, { relationship: '연애' }, '진지한 연애'),
      option('혼자 사는 생활을 즐기기', '혼자만의 시간을 지키며 생활 리듬을 만들었다.', { health: 2, wisdom: 1 }, { relationship: '비연애' }, '독립적인 생활'),
      option('친구들과 정기 모임 만들기', '달마다 만나는 약속이 생겨 관계가 깊어졌다.', { friends: 2, leadership: 1, cash: -1 }, { relationship: '친구 중심' }, '정기 모임 결성'),
      option('멀리 사는 연인과 일정 맞추기', '자주 만나기는 어려워도 연락과 방문 계획을 세웠다.', { friends: 1, cash: -2, health: -1, wisdom: 1 }, { relationship: '장거리 연애' }, '장거리 연애'),
    ];
    case '커리어': if (!p.employment || p.employment === '준비') return adultChoices('직업 사건', p, major); return [
      option('지금 자리에서 전문성 키우기', '어려운 업무를 맡아 전문성을 인정받았다.', { intelligence: 2, cash: 1, health: -1 }, { direction: '전문가' }, '전문 업무 담당'),
      option('현 직장에서 직무를 바꿔보기', '새 부서에서 다른 업무를 배우기 시작했다.', { intelligence: 2, nerve: 1, health: -1 }, { direction: '직무 전환' }, '직무 전환'),
      option('일하는 시간을 줄이고 회복하기', '소득 일부를 줄이고 일상과 건강을 돌봤다.', { health: 2, cash: -1, wisdom: 1 }, { direction: '일과 생활 균형' }, '근무 방식 조정'),
      option('팀을 맡아 관리자로 성장하기', '팀원의 일정을 조율하며 책임이 커졌다.', { leadership: 2, cash: 1, health: -1 }, { direction: '관리자' }, '팀 운영'),
      ...(p.career === '창업' || p.career === '프리랜서' ? [option('고객을 늘리고 동료를 구하기', '일감을 나누고 운영 비용을 관리하기 시작했다.', { leadership: 2, cash: -1, nerve: 1 }, { direction: '사업 확장' }, '사업 확장')] : []),
    ];
    case '가족과 생활': return [
      ...(p.relationship === '연애' || p.relationship === '장거리 연애' ? [
        option('연인과 결혼을 준비하기', '주거와 비용을 함께 의논하고 결혼을 결정했다.', { friends: 2, cash: -2, wisdom: 1 }, { relationship: '결혼', family: '부부' }, '결혼 준비'),
        option('서로의 속도를 존중하며 연애하기', '각자의 계획을 존중하며 관계를 이어갔다.', { friends: 1, health: 1, wisdom: 1 }, { family: '연인과 각자 생활' }, '관계의 속도 조율'),
      ] : []),
      ...(p.relationship === '결혼' ? [option('육아를 함께 시작하기', '돌봄 시간을 나누며 생활을 재정비했다.', { friends: 2, cash: -2, health: -1 }, { family: '자녀 돌봄' }, '육아 시작')] : []),
      option('부모님 돌봄 시간을 확보하기', '가족과 역할을 나눠 필요한 도움을 마련했다.', { friends: 1, cash: -1, health: -1, wisdom: 2 }, { family: '부모 돌봄' }, '가족 돌봄'),
      option('나만의 생활과 취미를 꾸리기', '정기적으로 즐길 활동을 찾아 일상에 여유가 생겼다.', { health: 2, nerve: 1, cash: -1 }, { family: '개인 생활 중심' }, '취미 생활 정착'),
      option('가족과 생활비 계획 세우기', '각자의 형편을 이야기하고 지출을 조율했다.', { cash: 1, wisdom: 2, friends: 1 }, { family: '가족 재정 협의' }, '가족 재정 조율'),
    ];
    case '생활의 변수': return [
      ...(p.career === '창업' || p.career === '프리랜서' ? [
        option('큰 계약의 대금이 늦어져 비용 줄이기', '고정비를 줄이고 현금 흐름을 다시 관리했다.', { cash: 1, wisdom: 2, health: -1 }, {}, '사업 자금 조정'),
        option('고객을 분산하고 장기 계약 찾기', '새 거래처를 확보해 수입의 변동을 줄였다.', { nerve: 2, leadership: 1, health: -1 }, {}, '거래처 다변화'),
      ] : [
        option('업무 변화에 맞춰 재교육 받기', '새 기술을 익혀 달라진 업무에 적응했다.', { intelligence: 2, cash: -1, health: -1 }, {}, '직무 재교육'),
        option('동료들과 업무를 재조정하기', '서로의 부담을 나누며 일정을 조정했다.', { leadership: 2, friends: 1 }, {}, '업무 조정'),
      ]),
      ...(p.housing === '전세' || p.housing === '월세 원룸' ? [
        option('계약 갱신 비용을 검토하고 이사 준비', '주거비를 비교해 다음 거처를 마련했다.', { wisdom: 2, cash: -1, health: -1 }, { housing: '이사 준비' }, '주거 재조정'),
      ] : [
        option('가족과 주거 계획 다시 의논하기', '생활 규칙과 비용을 다시 정리했다.', { friends: 1, wisdom: 2 }, {}, '주거 계획 협의'),
      ]),
      option('몸의 피로를 살피고 휴식 일정 확보', '속도를 줄이고 생활 리듬을 회복했다.', { health: 2, cash: -1, wisdom: 1 }, {}, '휴식과 회복'),
    ];
    case '인생의 방향': return [
      option('장기 저축과 주거 계획 세우기', '앞으로의 주거와 저축 목표를 정리했다.', { cash: 2, wisdom: 2 }, { direction: '재정 안정' }, '장기 재정 계획'),
      option('새 분야를 배우기', '배움에 시간과 비용을 들여 새 가능성을 열었다.', { intelligence: 2, nerve: 1, cash: -1 }, { direction: '재교육' }, '새 분야 학습'),
      option('건강과 휴식에 투자하기', '꾸준히 지킬 수 있는 운동과 휴식 습관을 만들었다.', { health: 2, wisdom: 1, cash: -1 }, { direction: '건강 중심' }, '건강 습관 정착'),
      option('주변 사람을 위한 활동 맡기', '지역과 모임에서 사람들을 연결하는 역할을 했다.', { leadership: 2, friends: 2, health: -1 }, { direction: '공동체 활동' }, '공동체 활동'),
    ];
    default: return null;
  }
}

export function adultStory(tag: string, p: LifeProfile): string | undefined {
  switch (tag) {
    case '취업 준비 사건': return p.employment === '재직' || p.employment === '독립' ? '다음 경력을 위해 준비할 기회가 생겼다. 일을 병행할지, 잠시 멈추고 배울지 고민한다.' : '채용 준비가 이어지고 있다. 지원 시기와 준비 방법을 선택할 때다.';
    case '취업 사건':
    case '이직 사건':
    case '직업 사건': return p.employment === '준비' ? '취업 준비를 이어가는 중이다. 다음 지원과 준비에 시간과 비용을 어떻게 쓸까?' : p.employment === '재직' ? '현재 직장에서 경력을 쌓고 있다. 이직 제안과 지금 자리의 조건을 비교할 때다.' : p.employment === '독립' ? '독립적으로 일하며 다음 계약과 일하는 방식을 고민한다.' : '졸업과 전역을 지나 첫 일자리를 준비할 때다. 어떤 경로로 시작할까?';
    case '주거': return `${p.career || '첫 일'}을 시작한 뒤 통근 시간과 생활비가 눈에 들어왔다. 어디에서 어떻게 살지 결정해야 한다.`;
    case '커리어': return `${p.career || '지금 일'}에서 몇 년을 보냈다. ${p.housing || '현재 주거'} 생활을 이어가면서 다음 경력을 어떻게 쌓을까?`;
    case '가족과 생활': return p.relationship === '연애' || p.relationship === '장거리 연애'
      ? '연인과 앞으로의 생활을 이야기할 기회가 생겼다. 두 사람의 일과 주거 계획을 함께 살펴본다.'
      : '가까운 사람들의 생활도 조금씩 변했다. 가족과 나의 시간, 비용을 어떻게 나눌지 고민한다.';
    case '생활의 변수': return p.career === '창업' || p.career === '프리랜서'
      ? '예상했던 계약 일정이 바뀌면서 이번 달 수입이 흔들린다. 일을 이어갈 방법을 찾아야 한다.'
      : '업무와 생활 일정이 겹쳐 계획을 조정해야 한다. 지금까지 선택한 주거와 일의 조건도 고려해 보자.';
    default: return undefined;
  }
}
