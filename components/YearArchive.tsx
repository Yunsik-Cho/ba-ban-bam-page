import React, { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import DiamondLogo from './DiamondLogo';

type EventAlbum = { month: number; title: string; note: string; photos: string[] };
const albums: EventAlbum[] = [
  { month: 2, title: '세부 여행', note: '함께 떠난 겨울 여행', photos: Array.from({ length: 7 }, (_, i) => `2월_세부_${i + 1}.webp`) },
  { month: 3, title: '보드게임', note: '게임으로 채운 저녁', photos: ['3월_보드게임.webp'] },
  { month: 4, title: '낚시', note: '바다에서 보낸 하루', photos: Array.from({ length: 4 }, (_, i) => `4월_낚시_${i + 1}.webp`) },
  { month: 4, title: '등산', note: '함께 오른 봄 산', photos: Array.from({ length: 3 }, (_, i) => `4월_등산_${i + 1}.webp`) },
  { month: 4, title: '청모', note: '반가운 얼굴들과 만남', photos: Array.from({ length: 2 }, (_, i) => `4월_청모_${i + 1}.webp`) },
  { month: 5, title: '보드게임', note: '다시 모여 즐긴 게임', photos: Array.from({ length: 2 }, (_, i) => `5월_보드게임_${i + 1}.webp`) },
  { month: 6, title: '영월 여행', note: '영월에서 함께한 시간', photos: Array.from({ length: 5 }, (_, i) => `6월_영월_${i + 1}.webp`) },
  { month: 6, title: '준형 결혼식', note: '축하와 기쁨을 나눈 날', photos: Array.from({ length: 2 }, (_, i) => `6월_준형결혼_${i + 1}.webp`) },
  { month: 8, title: '보드게임', note: '여름날의 게임 모임', photos: Array.from({ length: 2 }, (_, i) => `8월_보드게임_${i + 1}.webp`) },
  { month: 9, title: '등산', note: '가을 산행 기록', photos: Array.from({ length: 2 }, (_, i) => `9월_등산_${i + 1}.webp`) },
  { month: 11, title: '쭈꾸미 모임', note: '제철 쭈꾸미와 함께', photos: Array.from({ length: 2 }, (_, i) => `11월_쭈꾸미_${i + 1}.webp`) },
  { month: 12, title: '송년회', note: '한 해를 함께 마무리하며', photos: Array.from({ length: 2 }, (_, i) => `12월_송년회_${i + 1}.webp`) },
  { month: 12, title: '12월 모임', note: '연말에 모여 나눈 이야기', photos: [
    'KakaoTalk_20261224_101537675_07.webp', 'KakaoTalk_20261224_101537675_24.webp',
    'KakaoTalk_20261224_101537675_25.webp', 'KakaoTalk_20261224_104741881.webp', 'KakaoTalk_20261224_110533289.webp',
  ] },
];
const imageUrl = (file: string) => `/2026-album/${encodeURIComponent(file)}`;

export default function YearArchive({ onBack }: { onBack: () => void }) {
  const [month, setMonth] = useState<number | null>(null);
  const [lightbox, setLightbox] = useState<{ photos: string[]; index: number } | null>(null);
  const months = [...new Set(albums.map(album => album.month))];
  const visible = month === null ? albums : albums.filter(album => album.month === month);
  const moveLightbox = (offset: number) => setLightbox(current => current && ({
    ...current, index: (current.index + offset + current.photos.length) % current.photos.length,
  }));

  return <main className="min-h-screen overflow-x-hidden bg-neutral-950 px-4 py-6 text-white sm:px-8 sm:py-10">
    <div className="mx-auto max-w-6xl">
      <button onClick={onBack} className="text-sm font-bold text-gray-400 hover:text-white">← 허브로 돌아가기</button>
      <header className="mb-10 mt-9 text-center sm:mb-14">
        <DiamondLogo className="mx-auto mb-7 h-12 w-32" />
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-2 text-xs font-bold text-brand"><CalendarDays size={15} /> 2026 YEARBOOK</div>
        <h1 className="text-4xl font-black italic leading-none tracking-tighter sm:text-6xl">올해의 <span className="text-brand">바보이반</span></h1>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-gray-400">여행과 모임, 함께 축하한 순간들. 월별로 둘러보는 2026년의 기록입니다.</p>
      </header>

      <nav aria-label="월별 행사 필터" className="sticky top-3 z-20 mb-8 flex gap-2 overflow-x-auto rounded-2xl border border-white/10 bg-neutral-950/90 p-3 backdrop-blur">
        <button onClick={() => setMonth(null)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${month === null ? 'bg-brand text-white' : 'bg-white/5 text-gray-300'}`}>전체</button>
        {months.map(value => <button key={value} onClick={() => setMonth(value)} className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${month === value ? 'bg-brand text-white' : 'bg-white/5 text-gray-300'}`}>{value}월</button>)}
      </nav>

      <div className="space-y-12">
        {visible.map((album, index) => <section key={`${album.month}-${album.title}`} className="animate-[fadeIn_0.4s_ease-out]">
          <div className="mb-4 flex items-end gap-3">
            <span className="font-mono text-3xl font-black text-brand">{String(album.month).padStart(2, '0')}</span>
            <div><h2 className="text-xl font-black sm:text-2xl">{album.title}</h2><p className="mt-1 text-xs text-gray-500">{album.note} · 사진 {album.photos.length}장</p></div>
            <span className="ml-auto pb-1 text-xs font-bold text-gray-600">2026</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
            {album.photos.map((photo, photoIndex) => <button key={photo} onClick={() => setLightbox({ photos: album.photos, index: photoIndex })}
              className={`group relative overflow-hidden rounded-xl bg-neutral-900 focus:outline-none focus:ring-2 focus:ring-brand ${album.photos.length === 1 ? 'col-span-2 sm:col-span-2 lg:col-span-2' : ''}`}>
              <img src={imageUrl(photo)} alt={`${album.month}월 ${album.title} 사진 ${photoIndex + 1}`} loading={index < 2 ? 'eager' : 'lazy'} className={`w-full object-cover transition duration-500 group-hover:scale-105 ${album.photos.length === 1 ? 'aspect-[16/8]' : 'aspect-[4/3]'}`} />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-3 pt-8 text-left text-xs font-bold text-white opacity-0 transition group-hover:opacity-100">사진 크게 보기</span>
            </button>)}
          </div>
        </section>)}
      </div>
      <footer className="mt-16 border-t border-white/10 py-8 text-center text-xs text-gray-500">함께한 순간이 모여 바보이반의 한 해가 되었습니다.</footer>
    </div>

    {lightbox && <div role="dialog" aria-modal="true" aria-label="사진 크게 보기" className="fixed inset-0 z-[6000] flex items-center justify-center bg-black/95 p-4" onClick={() => setLightbox(null)}>
      <button aria-label="닫기" onClick={() => setLightbox(null)} className="absolute right-4 top-4 rounded-full bg-white/10 p-3 text-white"><X size={22} /></button>
      {lightbox.photos.length > 1 && <button aria-label="이전 사진" onClick={event => { event.stopPropagation(); moveLightbox(-1); }} className="absolute left-3 rounded-full bg-white/10 p-3 text-white sm:left-8"><ChevronLeft /></button>}
      <img src={imageUrl(lightbox.photos[lightbox.index])} alt={`사진 ${lightbox.index + 1}`} className="max-h-[88vh] max-w-[88vw] rounded-lg object-contain" onClick={event => event.stopPropagation()} />
      {lightbox.photos.length > 1 && <button aria-label="다음 사진" onClick={event => { event.stopPropagation(); moveLightbox(1); }} className="absolute right-3 rounded-full bg-white/10 p-3 text-white sm:right-8"><ChevronRight /></button>}
      <span className="absolute bottom-4 text-sm text-gray-300">{lightbox.index + 1} / {lightbox.photos.length}</span>
    </div>}
  </main>;
}
