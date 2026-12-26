import { requireUser } from './_auth.js';
import { ensureGalleryBucket, galleryClient } from './_galleryStorage.js';

type StoredRun = {
  id: string;
  user_id: string;
  player_name: string;
  birth_year: number;
  area: '양천구' | '구로구' | '강서구';
  occupation: string;
  middleSchool?: string;
  highSchool?: string;
  university: string;
  major: string;
  csat_score: number;
  ending: string;
  stats: { cash: number; money: number; health: number; friends: number; nerve: number; wisdom: number; luck: number; leadership: number; intelligence: number };
  scenes: string[];
  choices: string[];
  created_at: string;
};

const isUuid = (value: unknown): value is string => typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

const isStatRecord = (value: unknown): value is StoredRun['stats'] => {
  if (!value || typeof value !== 'object') return false;
  const stats = value as Record<string, unknown>;
  return ['cash', 'health', 'friends', 'nerve', 'wisdom', 'luck', 'leadership'].every(key => Number.isInteger(stats[key]) && (stats[key] as number) >= 0 && (stats[key] as number) <= 10) && Number.isInteger(stats.intelligence) && (stats.intelligence as number) >= 0 && (stats.intelligence as number) <= 100 &&
    Number.isSafeInteger(stats.money) && (stats.money as number) >= 0 && (stats.money as number) <= 1_000_000_000;
};

async function readAllRuns(): Promise<StoredRun[]> {
  await ensureGalleryBucket('gallery-data', false);
  const bucket = galleryClient().storage.from('gallery-data');
  const runs: StoredRun[] = [];
  for (let offset = 0; ; offset += 100) {
    const { data: members, error } = await bucket.list('life-scenario-runs', { limit: 100, offset });
    if (error) throw error;
    for (const memberFolder of members || []) {
      if (memberFolder.id) continue;
      const folder = `life-scenario-runs/${memberFolder.name}`;
      const memberRuns: Array<{ run: StoredRun; path: string }> = [];
      for (let fileOffset = 0; ; fileOffset += 100) {
        const { data: files, error: listError } = await bucket.list(folder, { limit: 100, offset: fileOffset });
        if (listError) throw listError;
        for (const file of files || []) {
          if (!file.id || !file.name.endsWith('.json')) continue;
          const { data, error: downloadError } = await bucket.download(`${folder}/${file.name}`);
          if (downloadError) throw downloadError;
          try {
            const run = JSON.parse(await data.text()) as StoredRun;
            if (run?.id && run?.player_name && run?.ending) memberRuns.push({ run, path: `${folder}/${file.name}` });
          } catch (error) { console.warn('[life] 기록 파일을 읽지 못했습니다.', error); }
        }
        if (!files || files.length < 100) break;
      }
      memberRuns.sort((a, b) => Date.parse(b.run.created_at) - Date.parse(a.run.created_at));
      runs.push(...memberRuns.slice(0, 1).map(item => item.run));
      const oldPaths = memberRuns.slice(1).map(item => item.path);
      if (oldPaths.length) {
        const { error: removeError } = await bucket.remove(oldPaths);
        if (removeError) throw removeError;
      }
    }
    if (!members || members.length < 100) break;
  }
  return runs.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const allRuns = await readAllRuns();
    const latestByUser = new Map<string, StoredRun>();
    for (const run of allRuns) {
      if (!latestByUser.has(run.user_id)) latestByUser.set(run.user_id, run);
    }
    const runs = [...latestByUser.values()].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    const lastRun = runs.find(run => run.user_id === auth.userId) || null;
    return Response.json({ runs, lastRun, otherRuns: runs }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('[life GET]', error instanceof Error ? error.message : error);
    return Response.json({ error: '결과 저장소를 읽지 못했습니다. Supabase의 gallery-data 저장소를 확인해 주세요.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const body = await request.json();
    if (!isUuid(body.runId) || ![1996, 1997].includes(body.birthYear) ||
      !['양천구', '구로구', '강서구'].includes(body.area) || typeof body.occupation !== 'string' || body.occupation.length > 80 ||
      (body.middleSchool !== undefined && (typeof body.middleSchool !== 'string' || body.middleSchool.length > 100)) ||
      (body.highSchool !== undefined && (typeof body.highSchool !== 'string' || body.highSchool.length > 100)) ||
      typeof body.university !== 'string' || !body.university.trim() || body.university.length > 100 ||
      typeof body.major !== 'string' || !body.major.trim() || body.major.length > 80 || !Number.isInteger(body.csatScore) || body.csatScore < 35 || body.csatScore > 99 ||
      typeof body.ending !== 'string' || !body.ending.trim() || body.ending.length > 80 || !isStatRecord(body.stats) ||
      !Array.isArray(body.scenes) || body.scenes.length < 8 || body.scenes.length > 24 || body.scenes.some((value: unknown) => typeof value !== 'string' || value.length > 120) ||
      !Array.isArray(body.choices) || body.choices.length !== body.scenes.length || body.choices.some((value: unknown) => typeof value !== 'string' || value.length > 120)) {
      return Response.json({ error: '게임 결과를 확인해 주세요.' }, { status: 400 });
    }
    const db = galleryClient();
    const { data: profile, error: profileError } = await db.from('profiles')
      .select('display_name').eq('id', auth.userId).maybeSingle();
    if (profileError || !profile) throw profileError || new Error('회원 프로필이 없습니다.');
    const run: StoredRun = {
      id: body.runId,
      user_id: auth.userId!,
      player_name: profile.display_name,
      birth_year: body.birthYear,
      area: body.area,
      occupation: body.occupation.trim() || '직업 없이 지냄',
      middleSchool: typeof body.middleSchool === 'string' ? body.middleSchool.trim() : '',
      highSchool: typeof body.highSchool === 'string' ? body.highSchool.trim() : '',
      university: body.university.trim(),
      major: body.major.trim(),
      csat_score: body.csatScore,
      ending: body.ending.trim(),
      stats: body.stats,
      scenes: body.scenes,
      choices: body.choices,
      created_at: new Date().toISOString(),
    };
    await ensureGalleryBucket('gallery-data', false);
    const bucket = db.storage.from('gallery-data');
    const folder = `life-scenario-runs/${auth.userId}`;
    const previousPaths: string[] = [];
    for (let offset = 0; ; offset += 100) {
      const { data: files, error: listError } = await bucket.list(folder, { limit: 100, offset });
      if (listError) throw listError;
      for (const file of files || []) if (file.id && file.name.endsWith('.json')) previousPaths.push(`${folder}/${file.name}`);
      if (!files || files.length < 100) break;
    }
    if (previousPaths.length) {
      const { error: removeError } = await bucket.remove(previousPaths);
      if (removeError) throw removeError;
    }
    const { error } = await bucket.upload(
      `${folder}/latest.json`,
      JSON.stringify(run),
      { contentType: 'application/json', upsert: true },
    );
    if (error) throw error;
    return Response.json({ run });
  } catch (error) {
    console.error('[life POST]', error instanceof Error ? error.message : error);
    return Response.json({ error: '결과를 저장하지 못했습니다. Supabase의 gallery-data 저장소 권한과 서버 키를 확인해 주세요.' }, { status: 500 });
  }
}
