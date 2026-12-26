# 바보이반 허브

React 19, TypeScript, Vite 기반의 회원용 허브입니다. Supabase 인증과 데이터베이스를 사용하며, Vercel API 함수는 `api/`에 있습니다.

## 로컬 실행

필요한 도구는 Node.js 20 이상과 npm입니다.

```powershell
npm install
Copy-Item .env.example .env.local
# .env.local의 예시 주소와 키를 실제 프로젝트 값으로 바꿉니다.
npm run dev
```

개발 서버는 `http://localhost:3000`에서 실행됩니다. 배포 빌드와 로컬 미리보기는 다음 명령으로 실행합니다.

로그인하려면 `.env.local`의 `VITE_SUPABASE_URL`과 `VITE_SUPABASE_PUBLISHABLE_KEY`가 실제 프로젝트 값이어야 합니다. API와 결과 저장 기능에는 서버용 `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWKS_URL`도 필요합니다. 환경 변수를 바꾼 뒤에는 개발 서버를 재시작하세요. Supabase Dashboard의 Auth URL 설정에서 Site URL에 `http://localhost:3000`을 넣고 Redirect URLs에도 `http://localhost:3000/**`를 허용해야 이메일 인증 후 로컬로 돌아올 수 있습니다.

```powershell
npm run build
npm run preview
```

## 환경 변수

`.env.example`을 `.env.local`로 복사한 뒤 아래 값을 설정하세요. `VITE_`가 붙은 값은 브라우저 번들에 포함되므로 공개 가능한 Supabase URL과 publishable key만 넣습니다. `SUPABASE_SECRET_KEY`와 `BLOB_READ_WRITE_TOKEN`은 서버 전용이며 `VITE_`를 붙이면 안 됩니다.

| 변수 | 용도 | 필수 위치 |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | 브라우저 Supabase 연결 주소 | 브라우저, Vercel |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | 브라우저 인증 및 공개 API 키 | 브라우저, Vercel |
| `SUPABASE_URL` | 서버 Supabase 연결 주소 | 서버, Vercel |
| `SUPABASE_PUBLISHABLE_KEY` | 서버 인증 컨텍스트용 공개 키 | `.env.local` 예시, Vercel 서버 |
| `SUPABASE_SECRET_KEY` | 서버 전용 DB/Storage 관리 키 | 서버, Vercel |
| `SUPABASE_JWKS_URL` | Supabase 토큰 서명 키 주소 | `.env.local` 예시, Vercel 서버 |
| `BLOB_READ_WRITE_TOKEN` | 기존 Vercel Blob 데이터를 읽는 토큰 | 기존 Blob 데이터 연결 시 선택 |

키 값은 Supabase 프로젝트의 API 설정에서 확인합니다. URL은 `https://<project-ref>.supabase.co`, JWKS 주소는 `https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json` 형태입니다. 실제 비밀 키를 저장소에 커밋하지 마세요.

## Supabase 초기 설정

Supabase SQL Editor에서 필요한 스크립트를 실행합니다.

1. `supabase/live_polls.sql`: 실시간 투표 테이블, 원자적 투표 RPC, 종료 처리 작업
2. `supabase/activity.sql`: 활동 수치와 종합 명예의 전당 데이터
3. `supabase/auto_approve_members.sql`: 현재 설정대로 신규/대기 회원 자동 승인
4. `supabase/dodge_game.sql`, `supabase/youth_games.sql`: 게임 기록 기능을 사용할 때

기존 DB에서 활동 통계 접근 오류가 나면 `supabase/fix_activity_access.sql`을 추가 실행합니다. `live_polls.sql`의 1초 간격 자동 종료에는 Supabase에서 `pg_cron` 확장을 사용할 수 있어야 합니다. 이를 지원하지 않는 환경에서는 API 요청 시 종료 상태가 정리됩니다.

## 기능 동작

- 회원은 승인된 계정으로 로그인해야 허브 기능과 API를 사용할 수 있습니다.
- 실시간 투표는 Supabase DB의 `apply_live_poll` 함수가 투표를 원자적으로 저장합니다. 저장 후 Supabase Broadcast로 다른 열린 투표 화면에 변경을 알리고, 화면은 알림을 받으면 최신 데이터를 다시 읽습니다. Supabase Presence는 현재 페이지에 연결된 회원만 표시하고 진행 중인 찬반 인원을 집계하는 데 사용합니다. 정기 폴링은 사용하지 않으며, 연결 오류나 탭 복귀 시 Realtime을 다시 연결하고 최신 데이터를 읽습니다.
- 투표 마감은 작성자가 종료를 누른 뒤 5초간 진행 중인 입력을 받고 종료됩니다. `pg_cron` 작업은 방문자가 없어도 종료 결과를 확정합니다.
- 활동 명예의 전당은 승인 회원만 포함합니다. 각 회원의 이미지, 좋아요, 댓글, 접속 수치는 그대로 표시하며 이미지·좋아요·댓글은 건당 1점, 접속은 건당 0.1점으로 합산한 종합 점수 순위를 표시합니다. 동점이면 이름과 회원 ID 순으로 정렬합니다.
- 이미지 수는 활동 기록만 믿지 않고 Supabase 사진 저장소와 설정된 경우 기존 Vercel Blob의 실제 `pulitzer/<회원 ID>/` 사진도 확인해 누락을 보정합니다. 이전에 올린 사진도 통계에 포함됩니다.
- 관리자 회원 삭제는 Auth 계정, 프로필, 활동 수치, 게임 순위 기록을 삭제합니다. 공개 갤러리 사진은 보존됩니다.
- 인생 시나리오 결과는 기존 `gallery-data` Storage 버킷에 회원·플레이별 JSON으로 저장합니다. 챕터 이야기와 직업 선택은 매 플레이 무작위로 구성합니다.
- 접속 수는 회원별 브라우저 탭 세션을 한 번 기록합니다. `sessionStorage` 기준이라 탭을 닫고 새로 열면 새 접속으로 집계됩니다.

## 배포

Vercel 프로젝트의 환경 변수에 브라우저용 변수와 서버용 변수를 각각 등록합니다. API 서버 변수에는 `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWKS_URL`을 설정합니다. 기존 사진 데이터가 Vercel Blob에 있으면 `BLOB_READ_WRITE_TOKEN`도 설정합니다.

Supabase Auth의 사이트 URL과 redirect URL에도 배포 도메인 및 로컬 개발 주소를 등록해야 로그인 리디렉션이 동작합니다.
