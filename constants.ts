
import { Character } from './types.ts';

// Vercel Blob 스토리지의 루트 URL
export const BLOB_ROOT_URL = 'https://vyz3k5asflxz0n5o.public.blob.vercel-storage.com';
const BASE_URL = `${BLOB_ROOT_URL}/fashion-king`;

// Shared constants for image/video fallbacks and error handling
export const SAMPLE_IMAGE = 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=1000&auto=format&fit=crop';
export const SAMPLE_VIDEO = 'https://assets.mixkit.co/videos/preview/mixkit-fashion-model-on-a-yellow-background-34446-large.mp4';
export const EXTENSIONS = ['.jpg', '.png', '.jpeg', '.JPG', '.PNG', '.JPEG'];
export const VIDEO_EXTENSIONS = ['.mp4', '.MP4', '.mov', '.MOV'];

export const CHARACTERS: Character[] = [
  {
    id: '13',
    name: '조윤식',
    role: '중앙 관리 본부',
    description: '바보이반의 정점이자 비전을 제시하는 리더입니다.',
    orgImageUrl: `${BASE_URL}/13/upper_image.png`,
    backImageUrl: `${BASE_URL}/13/fashion_image.jpg`,
    videoUrl: `${BASE_URL}/13/video.MP4`,
  },
  {
    id: '10',
    name: '신준휘',
    role: '경영지원본부 / 경호팀',
    description: '철저한 보안과 경호로 조직의 안전을 책임집니다.',
    orgImageUrl: `${BASE_URL}/10/upper_image.jpg`,
    backImageUrl: `${BASE_URL}/10/fashion_image.png`,
    videoUrl: `${BASE_URL}/10/video.mp4`,
  },
  {
    id: '7',
    name: '박준형',
    role: '경영지원본부 / 시설관리팀',
    description: '최적의 업무 환경을 위해 모든 시설을 완벽하게 관리합니다.',
    orgImageUrl: `${BASE_URL}/7/upper_image.png`,
    backImageUrl: `${BASE_URL}/7/fashion_image.png`,
    videoUrl: `${BASE_URL}/7/video.mp4`,
  },
  {
    id: '14',
    name: '김상우',
    role: '경영지원본부 / 의료팀',
    description: '임직원의 건강과 안녕을 책임지는 의료 전문가입니다.',
    orgImageUrl: `${BASE_URL}/14/upper_image.jpg`,
    backImageUrl: `${BASE_URL}/14/fashion_image.jpg`,
    videoUrl: `${BASE_URL}/14/video.mp4`,
  },
  {
    id: '12',
    name: '전시완',
    role: '경영지원본부 / 총무팀',
    description: '조직의 원활한 운영을 돕는 살림꾼 역할을 수행합니다.',
    orgImageUrl: `${BASE_URL}/12/upper_image.png`,
    backImageUrl: `${BASE_URL}/12/fashion_image.png`,
    videoUrl: `${BASE_URL}/12/video.mp4`,
  },
  {
    id: '5',
    name: '김태훈',
    role: '재무관리본부',
    description: '정교한 자산 관리와 재무 전략으로 조직의 내실을 다집니다.',
    orgImageUrl: `${BASE_URL}/5/upper_image.png`,
    backImageUrl: `${BASE_URL}/5/fashion_image.png`,
    videoUrl: `${BASE_URL}/5/video.mp4`,
  },
  {
    id: '2',
    name: '김성민',
    role: '법무·준법본부',
    description: '법률적 리스크를 검토하고 정의로운 운영을 지원합니다.',
    orgImageUrl: `${BASE_URL}/2/upper_image.png`,
    backImageUrl: `${BASE_URL}/2/fashion_image.png`,
    videoUrl: `${BASE_URL}/2/video.mp4`,
  },
  {
    id: '6',
    name: '박영민',
    role: '법무·준법본부',
    description: '투명한 경영을 위한 준법 감시 업무를 수행합니다.',
    orgImageUrl: `${BASE_URL}/6/upper_image.png`,
    backImageUrl: `${BASE_URL}/6/fashion_image.png`,
    videoUrl: `${BASE_URL}/6/video.mp4`,
  },
  {
    id: '3',
    name: '김성휘',
    role: '마케팅본부 / 중국',
    description: '중국 시장의 트렌드를 분석하고 글로벌 확장을 주도합니다.',
    orgImageUrl: `${BASE_URL}/3/upper_image.jpg`,
    backImageUrl: `${BASE_URL}/3/fashion_image.jpg`,
    videoUrl: `${BASE_URL}/3/video.mp4`,
  },
  {
    id: '8',
    name: '변정욱',
    role: '마케팅본부 / 미디어',
    description: '강력한 미디어 콘텐츠로 브랜드 가치를 전파합니다.',
    orgImageUrl: `${BASE_URL}/8/upper_image.jpg`,
    backImageUrl: `${BASE_URL}/8/fashion_image.jpg`,
    videoUrl: `${BASE_URL}/8/video.mp4`,
  },
  {
    id: '4',
    name: '김태호',
    role: '생활문화본부 / 생활건강팀',
    description: '웰빙과 건강한 라이프스타일을 제안합니다.',
    orgImageUrl: `${BASE_URL}/4/upper_image.jpg`,
    backImageUrl: `${BASE_URL}/4/fashion_image.jpg`,
    videoUrl: `${BASE_URL}/4/video.mp4`,
  },
  {
    id: '9',
    name: '송현섭',
    role: '생활문화본부 / 미식전략팀',
    description: '최고의 미식 경험을 위한 전략을 수립합니다.',
    orgImageUrl: `${BASE_URL}/9/upper_image.jpg`,
    backImageUrl: `${BASE_URL}/9/fashion_image.jpg`,
    videoUrl: `${BASE_URL}/9/video.mp4`,
  },
  {
    id: '1',
    name: '안치훈',
    role: '사업전략본부 / 투자관리팀',
    description: '미래 성장을 위한 핵심 자산을 발굴하고 관리합니다.',
    orgImageUrl: `${BASE_URL}/1/upper_image.jpg`,
    backImageUrl: `${BASE_URL}/1/fashion_image.jpg`,
    videoUrl: `${BASE_URL}/1/video.mp4`,
  },
  {
    id: '11',
    name: '이민재',
    role: '사업전략본부 / 전략기획팀',
    description: '조직의 미래 로드맵을 설계하는 핵심 브레인입니다.',
    orgImageUrl: `${BASE_URL}/11/upper_image.jpg`,
    backImageUrl: `${BASE_URL}/11/fashion_image.jpg`,
    videoUrl: `${BASE_URL}/11/video.mp4`,
  },
];
