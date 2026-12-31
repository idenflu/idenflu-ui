import { fillIconNames, type FillIconName, type IconName } from "@idenflu/idf-ui-react/icons/names";

/**
 * Catalog metadata for the Foundations icon list.
 * Name patterns keep the previous single category of general icons. Equipment and
 * logistics membership is listed explicitly so one icon can appear in several
 * categories while the full list still shows every icon once.
 */
export const allIconsCategory = "전체";
export const fallbackIconCategory = "상태·기타";

type PatternCategory = { label: string; pattern: RegExp };
type ListedCategory = { label: string; names: readonly IconName[] };

const patternCategories: readonly PatternCategory[] = [
  {
    label: "탐색·화살표",
    pattern:
      /^(arrow|keyboard|chevrons|home|menu|external-link|panel|search|zoom)/,
  },
  {
    label: "파일·편집",
    pattern:
      /^(file|folder|clipboard|copy|edit|pen|save|trash|archive|attachment|upload|download|printer|undo|redo|crop|text|line-height|csv|pdf|bold|italic|underline|strike|ordered-list|indent|outdent|sticky-note|receipt)/,
  },
  {
    label: "사용자·보안",
    pattern: /^(user|shield|lock|unlock|key$|login|logout|hierarchy)/,
  },
  {
    label: "데이터·화면",
    // `sort` is bounded so the logistics `sorter` and `sorting` icons stay out of this group.
    pattern:
      /^(chart|table|list|grid|column|rows|pin-column|compare|kanban|group-rows|select-all|sum|timeline|workflow|palette|keyboard|dashboard|database|server|cloud|layers|trending|activity|sort(?:-|$)|filter|sliders|settings|tree|maximize|minimize)/,
  },
  {
    label: "소통·미디어",
    pattern:
      /^(bell|chat|message|mail|headset|reply|megaphone|inbox|send|image|camera|video|mic|phone|smartphone|monitor|at-sign|qr-code|barcode|play|pause|heart|star|bookmark|share|link|plug|wifi|scan)/,
  },
];

const conveyorIcons = [
  "conveyor",
  "conveyor-belt",
  "conveyor-roller",
  "conveyor-chain",
  "conveyor-curve",
  "conveyor-junction",
] as const satisfies readonly IconName[];
// Automated transport equipment belongs to both equipment and logistics.
const sharedEquipmentIcons = [
  ...conveyorIcons,
  "agv",
  "amr",
  "lift",
  "sorter",
] as const satisfies readonly IconName[];

const listedCategories: readonly ListedCategory[] = [
  {
    label: "설비",
    names: [
      ...sharedEquipmentIcons,
      "factory",
      "wrench",
      "gauge",
      "thermometer",
      "zap",
      "power",
      "activity",
      "motor",
      "sensor",
      "roller",
      "gear",
      "valve",
      "pump",
      "robot-arm",
      "emergency-stop",
      "preventive-maintenance",
      "fault",
      "vibration",
      "pressure",
    ],
  },
  {
    label: "물류",
    names: [
      ...sharedEquipmentIcons,
      "truck",
      "package",
      "warehouse",
      "barcode",
      "qr-code",
      "scan-line",
      "forklift",
      "pallet",
      "storage-rack",
      "platform-cart",
      "cargo-container",
      "inbound",
      "outbound",
      "picking",
      "sorting",
      "packing",
      "returns",
    ],
  },
];

export const iconCategoryLabels: readonly string[] = [
  ...patternCategories.map((item) => item.label),
  ...listedCategories.map((item) => item.label),
  fallbackIconCategory,
];

export interface IconDescription {
  /** Short Korean purpose shown in the catalog. */
  label: string;
  /** Korean and English words people type to find the icon. */
  keywords: readonly string[];
}

/**
 * Korean name, synonyms and purposes people type to find an icon.
 * Entries cover the 22 Fill icons, common actions such as search, and the equipment
 * and logistics icons. A word shared by several icons lists every one of them, and the
 * list still shows each icon once.
 */
export const iconDescriptions: Partial<Record<IconName, IconDescription>> = {
  // Fill: selection toggles
  bookmark: { label: "북마크", keywords: ["북마크", "책갈피", "스크랩", "나중에 보기"] },
  star: { label: "즐겨찾기", keywords: ["즐겨찾기", "별", "별표", "중요 표시", "평점"] },
  heart: { label: "좋아요", keywords: ["좋아요", "하트", "관심", "찜"] },
  pin: { label: "고정", keywords: ["고정", "핀", "상단 고정"] },
  "pin-off": { label: "고정 해제", keywords: ["고정 해제", "핀 해제"] },
  // Fill: filter and menus
  filter: { label: "필터", keywords: ["필터", "거르기", "조건", "필터 적용"] },
  "filter-clear": { label: "필터 해제", keywords: ["필터 해제", "필터 초기화", "조건 지우기"] },
  home: { label: "홈", keywords: ["홈", "메인", "첫 화면", "처음으로"] },
  dashboard: { label: "대시보드", keywords: ["대시보드", "현황판", "요약 화면"] },
  grid: { label: "격자 보기", keywords: ["격자", "그리드", "바둑판", "카드 보기", "타일"] },
  folder: { label: "폴더", keywords: ["폴더", "프로젝트", "분류함"] },
  "folder-open": { label: "열린 폴더", keywords: ["열린 폴더", "폴더 열기"] },
  clock: { label: "시간", keywords: ["시계", "시간", "시각", "소요 시간"] },
  calendar: { label: "달력", keywords: ["달력", "캘린더", "날짜", "일정"] },
  user: { label: "사용자", keywords: ["사용자", "멤버", "계정", "프로필", "사람"] },
  users: { label: "사용자 목록", keywords: ["사용자 목록", "멤버 목록", "팀", "그룹"] },
  "shield-check": { label: "보안 확인", keywords: ["보안 확인", "권한 허용", "접근 허용", "인증", "보호됨"] },
  settings: { label: "설정", keywords: ["설정", "환경 설정", "톱니바퀴", "옵션"] },
  bell: { label: "알림", keywords: ["알림", "벨", "공지", "종"] },
  // Fill: results and work states, shown with a message
  info: { label: "정보·안내", keywords: ["정보", "안내", "참고", "설명"] },
  "check-circle": { label: "성공·완료", keywords: ["성공", "완료", "확인됨", "승인", "통과"] },
  warning: { label: "주의·경고", keywords: ["경고", "주의", "위험", "느낌표"] },
  "x-circle": { label: "오류·실패", keywords: ["오류", "실패", "에러", "거부"] },
  "pause-circle": { label: "보류", keywords: ["보류", "일시 정지", "중단", "대기"] },
  "minus-circle": { label: "비활성", keywords: ["비활성", "제외", "사용 안 함", "해당 없음"] },
  ban: { label: "차단·금지", keywords: ["차단", "금지", "사용 불가", "제한"] },
  // Common actions
  search: { label: "검색", keywords: ["검색", "돋보기", "조회", "찾기"] },
  plus: { label: "추가", keywords: ["추가", "더하기", "새로 만들기", "플러스"] },
  minus: { label: "빼기", keywords: ["빼기", "감소", "마이너스"] },
  x: { label: "닫기", keywords: ["닫기", "취소", "엑스", "지우기"] },
  check: { label: "확인", keywords: ["확인", "체크", "선택됨", "완료 표시"] },
  edit: { label: "편집", keywords: ["편집", "수정", "연필", "고치기"] },
  trash: { label: "삭제", keywords: ["삭제", "휴지통", "버리기"] },
  save: { label: "저장", keywords: ["저장", "저장하기", "디스크"] },
  copy: { label: "복사", keywords: ["복사", "복제", "사본"] },
  download: { label: "다운로드", keywords: ["다운로드", "내려받기"] },
  upload: { label: "업로드", keywords: ["업로드", "올리기", "파일 올리기"] },
  attachment: { label: "첨부", keywords: ["첨부", "첨부 파일", "클립"] },
  csv: { label: "CSV 파일", keywords: ["CSV 내보내기", "쉼표 구분 파일"] },
  pdf: { label: "PDF 파일", keywords: ["PDF 내려받기", "인쇄 문서"] },
  "pin-column-start": { label: "앞쪽 열 고정", keywords: ["열 고정", "시작 열", "왼쪽 고정"] },
  "pin-column-end": { label: "끝쪽 열 고정", keywords: ["열 고정", "마지막 열", "오른쪽 고정"] },
  "column-widen": { label: "열 너비 늘리기", keywords: ["너비 늘리기", "열 확장", "폭 늘리기"] },
  "column-narrow": { label: "열 너비 줄이기", keywords: ["너비 줄이기", "열 축소", "폭 줄이기"] },
  compare: { label: "비교", keywords: ["역할 비교", "권한 비교", "변경 비교"] },
  "chart-gantt": { label: "간트 차트", keywords: ["간트", "일정표", "프로젝트 일정"] },
  kanban: { label: "칸반 보드", keywords: ["칸반", "작업 보드"] },
  "file-warning": { label: "파일 오류", keywords: ["오류 파일", "업로드 실패", "등록 오류"] },
  "file-return": { label: "문서 반려", keywords: ["반려", "결재 반려", "서류 반환"] },
  receipt: { label: "영수증", keywords: ["거래 명세서", "정산", "지출 증빙"] },
  bold: { label: "굵게", keywords: ["굵은 글씨", "볼드"] },
  italic: { label: "기울임", keywords: ["이탤릭", "기울임꼴"] },
  underline: { label: "밑줄", keywords: ["밑줄 긋기"] },
  strike: { label: "취소선", keywords: ["가운데 줄"] },
  "ordered-list": { label: "번호 목록", keywords: ["숫자 목록", "순서 목록"] },
  indent: { label: "들여쓰기", keywords: ["들여 쓰기"] },
  outdent: { label: "내어쓰기", keywords: ["내어 쓰기"] },
  "shopping-cart": { label: "구매·주문", keywords: ["구매 품의", "주문 등록"] },
  refund: { label: "결제 환불", keywords: ["결제 취소", "환불 승인"] },
  percent: { label: "할인율", keywords: ["할인 적용", "수수료율"] },
  "calendar-range": { label: "기간 조회", keywords: ["근태 집계", "계약 기간"] },
  "user-assign": { label: "담당자 변경", keywords: ["영업 배정", "상담 이관"] },
  "sticky-note": { label: "내부 메모", keywords: ["상담 메모", "작업 비고"] },
  building: { label: "거래처", keywords: ["고객사", "계약 법인"] },
  sum: { label: "합계", keywords: ["소계", "표 소계", "매출 합산"] },
  "select-all": { label: "전체 선택", keywords: ["목록 전체", "일괄 처리"] },
  "group-rows": { label: "행 그룹", keywords: ["부서별 묶기", "항목 그룹"] },
  "panel-right": { label: "상세 패널", keywords: ["목록·상세", "속성 편집"] },
  workflow: { label: "업무 흐름", keywords: ["결재선", "작업 단계"] },
  hourglass: { label: "처리 대기", keywords: ["승인 대기", "작업 대기열"] },
  flag: { label: "중요 표시", keywords: ["우선순위", "후속 조치"] },
  "calendar-off": { label: "휴무일", keywords: ["휴가 신청", "예약 불가"] },
  wallet: { label: "예산", keywords: ["배정액", "잔액 조회"] },
  "credit-card": { label: "카드 결제", keywords: ["결제 수단", "법인카드"] },
  calculator: { label: "계산", keywords: ["견적 세액", "금액 계산"] },
  store: { label: "매장", keywords: ["지점 선택", "매장별 실적"] },
  megaphone: { label: "공지", keywords: ["공지 작성", "전사 안내"] },
  headset: { label: "고객 상담", keywords: ["상담 목록", "지원 센터"] },
  "mail-open": { label: "읽은 알림", keywords: ["읽음 처리", "받은 메시지"] },
  reply: { label: "답장", keywords: ["문의 답변", "댓글 회신"] },
  "chart-combo": { label: "복합 차트", keywords: ["목표 대비 실적"] },
  "chart-donut": { label: "도넛 차트", keywords: ["비중", "채널 구성"] },
  "chart-area": { label: "영역 차트", keywords: ["누적 추이", "사용량"] },
  timeline: { label: "타임라인", keywords: ["감사 기록", "처리 이력"] },
  wifi: { label: "연결됨", keywords: ["네트워크", "설비 상태"] },
  "cloud-check": { label: "서버 저장 완료", keywords: ["초안 자동 저장", "동기화"] },
  keyboard: { label: "키보드", keywords: ["단축키 안내", "키 조작"] },
  palette: { label: "테마 색상", keywords: ["브랜드 색", "테마 편집"] },
  "file-zip": { label: "압축 파일", keywords: ["자료 묶음", "프로젝트 ZIP"] },
  "file-code": { label: "코드 파일", keywords: ["JSON 설정", "XML 문서"] },
  "file-word": { label: "워드 문서", keywords: ["계약서", "DOCX 첨부"] },
  "file-lock": { label: "보호 문서", keywords: ["열람 제한", "비공개 첨부"] },
  excel: { label: "엑셀", keywords: ["엑셀", "스프레드시트", "내보내기"] },
  printer: { label: "인쇄", keywords: ["인쇄", "프린터", "출력"] },
  menu: { label: "메뉴", keywords: ["메뉴", "햄버거", "전체 메뉴"] },
  "more-horizontal": { label: "더 보기", keywords: ["더 보기", "기타 작업", "줄임표"] },
  "more-vertical": { label: "더 보기(세로)", keywords: ["더 보기", "기타 작업", "케밥 메뉴"] },
  "external-link": { label: "새 창 열기", keywords: ["새 창", "외부 링크", "바로가기"] },
  link: { label: "링크", keywords: ["링크", "연결", "URL"] },
  share: { label: "공유", keywords: ["공유", "공유하기"] },
  send: { label: "보내기", keywords: ["보내기", "전송", "발송"] },
  mail: { label: "메일", keywords: ["메일", "이메일", "우편"] },
  lock: { label: "잠금", keywords: ["잠금", "자물쇠", "잠김", "비공개"] },
  unlock: { label: "잠금 해제", keywords: ["잠금 해제", "열림", "공개"] },
  visibility: { label: "표시", keywords: ["표시", "보이기", "눈", "비밀번호 보기"] },
  "visibility-off": { label: "숨기기", keywords: ["숨기기", "숨김", "가리기", "비밀번호 숨기기"] },
  "help-circle": { label: "도움말", keywords: ["도움말", "물음표", "질문"] },
  history: { label: "이력", keywords: ["이력", "기록", "변경 이력", "최근"] },
  undo: { label: "실행 취소", keywords: ["실행 취소", "되돌리기"] },
  redo: { label: "다시 실행", keywords: ["다시 실행", "재실행"] },
  login: { label: "로그인", keywords: ["로그인", "접속"] },
  logout: { label: "로그아웃", keywords: ["로그아웃", "나가기"] },
  sort: { label: "정렬", keywords: ["정렬", "순서"] },
  "sort-ascending": { label: "오름차순 정렬", keywords: ["오름차순", "정렬"] },
  "sort-descending": { label: "내림차순 정렬", keywords: ["내림차순", "정렬"] },
  tag: { label: "태그", keywords: ["태그", "라벨", "꼬리표"] },
  location: { label: "위치", keywords: ["위치", "지도", "장소", "주소"] },
  image: { label: "이미지", keywords: ["이미지", "사진", "그림"] },
  globe: { label: "언어·지역", keywords: ["언어", "지역", "지구본", "국제"] },
  sun: { label: "밝은 테마", keywords: ["밝은 테마", "라이트 모드", "태양"] },
  moon: { label: "어두운 테마", keywords: ["어두운 테마", "다크 모드", "야간"] },
  // Equipment and logistics
  conveyor: { label: "컨베이어 설비", keywords: ["컨베이어", "이송 설비"] },
  wrench: { label: "점검·정비", keywords: ["정비", "점검", "수리", "공구", "렌치"] },
  factory: { label: "공장·생산 시설", keywords: ["공장", "생산", "제조", "시설"] },
  gauge: { label: "계기·부하", keywords: ["계기", "게이지", "부하", "속도"] },
  thermometer: { label: "온도", keywords: ["온도", "온도계"] },
  zap: { label: "전력·에너지", keywords: ["전력", "전기", "에너지"] },
  power: { label: "전원", keywords: ["전원", "켜기", "끄기"] },
  activity: { label: "가동·신호", keywords: ["가동", "신호", "모니터링"] },
  truck: { label: "운송·배송", keywords: ["트럭", "운송", "배송", "화물차"] },
  package: { label: "상자·화물", keywords: ["상자", "박스", "화물", "택배", "패키지"] },
  warehouse: { label: "창고·재고", keywords: ["창고", "재고", "보관", "물류 센터"] },
  barcode: { label: "바코드", keywords: ["바코드", "식별"] },
  "qr-code": { label: "QR 코드", keywords: ["QR 코드", "큐알"] },
  "scan-line": { label: "스캔·판독", keywords: ["스캔", "스캐너", "판독"] },
  motor: { label: "모터·구동부", keywords: ["모터", "전동기", "구동", "구동 모터"] },
  sensor: { label: "센서·감지", keywords: ["센서", "감지", "광전 센서", "근접 센서"] },
  roller: { label: "롤러 부품", keywords: ["롤러", "드럼", "축"] },
  gear: { label: "기어·동력 전달", keywords: ["기어", "톱니", "감속기", "동력 전달"] },
  valve: { label: "밸브·유량 개폐", keywords: ["밸브", "개폐", "유량"] },
  pump: { label: "펌프·유체 이송", keywords: ["펌프", "유체", "토출"] },
  "robot-arm": { label: "로봇팔", keywords: ["로봇팔", "로봇 암", "로봇", "협동 로봇"] },
  agv: { label: "무인 운반차(AGV)", keywords: ["AGV", "무인 운반차", "유도 주행", "경로 주행"] },
  amr: { label: "자율 이동 로봇(AMR)", keywords: ["AMR", "자율 이동 로봇", "자율 주행", "이동 로봇"] },
  lift: { label: "리프트·승강", keywords: ["리프트", "승강", "승강기", "수직 반송"] },
  sorter: { label: "소터·자동 분류기", keywords: ["소터", "자동 분류기", "분류기", "분기 배출"] },
  "conveyor-belt": { label: "벨트형 컨베이어", keywords: ["컨베이어", "벨트", "벨트형"] },
  "conveyor-roller": { label: "롤러형 컨베이어", keywords: ["컨베이어", "롤러", "롤러형"] },
  "conveyor-chain": { label: "체인형 컨베이어", keywords: ["컨베이어", "체인", "체인형"] },
  "conveyor-curve": { label: "곡선형 컨베이어", keywords: ["컨베이어", "곡선", "곡선형", "커브"] },
  "conveyor-junction": { label: "분기·합류 컨베이어", keywords: ["컨베이어", "분기", "합류", "정션"] },
  forklift: { label: "지게차", keywords: ["지게차", "포크리프트", "하역"] },
  pallet: { label: "팔레트", keywords: ["팔레트", "파렛트"] },
  "storage-rack": { label: "적재 랙", keywords: ["랙", "적재 랙", "선반", "로케이션"] },
  "platform-cart": { label: "운반 카트", keywords: ["카트", "운반 카트", "대차"] },
  "cargo-container": { label: "화물 컨테이너", keywords: ["컨테이너", "화물 컨테이너", "해상 운송", "수출입"] },
  inbound: { label: "입고", keywords: ["입고", "입하", "반입"] },
  outbound: { label: "출고", keywords: ["출고", "출하", "반출", "발송"] },
  picking: { label: "피킹", keywords: ["피킹", "집품", "꺼내기"] },
  sorting: { label: "분류 작업", keywords: ["분류", "분류 작업", "구분", "소팅"] },
  packing: { label: "포장 작업", keywords: ["포장", "포장 작업", "패킹"] },
  returns: { label: "반품", keywords: ["반품", "회수", "반송"] },
  "emergency-stop": { label: "비상 정지", keywords: ["비상 정지", "긴급 정지", "정지 버튼", "E-Stop"] },
  "preventive-maintenance": { label: "예방 정비", keywords: ["예방 정비", "정기 점검", "계획 정비", "보전"] },
  fault: { label: "고장", keywords: ["고장", "결함", "설비 이상", "장애"] },
  vibration: { label: "진동", keywords: ["진동", "떨림", "진동 감시"] },
  pressure: { label: "압력", keywords: ["압력", "압력계", "공압", "유압"] },
};

export interface FacilityLogisticsIconGroup {
  id: string;
  label: string;
  description: string;
  names: readonly IconName[];
}

/** The 32 equipment and logistics icons added together, in the order of the request. */
export const facilityLogisticsIconGroups: readonly FacilityLogisticsIconGroup[] = [
  {
    id: "parts",
    label: "설비·부품",
    description: "구동·감지·동력 전달과 유체 제어 부품",
    names: ["motor", "sensor", "roller", "gear", "valve", "pump"],
  },
  {
    id: "automation",
    label: "자동화 설비",
    description: "AGV는 바닥 유도선을, AMR은 주변 감지를 표시합니다.",
    names: ["robot-arm", "agv", "amr", "lift", "sorter"],
  },
  {
    id: "conveyors",
    label: "컨베이어",
    description: "기존 conveyor는 설비 전체를, 세부 유형은 이송 방식과 배치를 나타냅니다.",
    names: ["conveyor-belt", "conveyor-roller", "conveyor-chain", "conveyor-curve", "conveyor-junction"],
  },
  {
    id: "equipment",
    label: "물류 장비",
    description: "하역·적재·운반·보관 장비",
    names: ["forklift", "pallet", "storage-rack", "platform-cart", "cargo-container"],
  },
  {
    id: "operations",
    label: "물류 작업",
    description: "입고는 상자로 들어오는 화살표, 출고는 상자에서 나가는 화살표입니다. package는 물품, packing은 포장 작업입니다.",
    names: ["inbound", "outbound", "picking", "sorting", "packing", "returns"],
  },
  {
    id: "maintenance",
    label: "설비 관리",
    description: "정지·정비·고장과 계측 항목",
    names: ["emergency-stop", "preventive-maintenance", "fault", "vibration", "pressure"],
  },
];

export interface FillIconGroup {
  id: string;
  label: string;
  usage: string;
  names: readonly FillIconName[];
}

/** The 22 icons with a Fill drawing, grouped by the state that uses Fill. */
export const fillIconGroups: readonly FillIconGroup[] = [
  { id: "toggles", label: "선택 토글", usage: "북마크 저장, 즐겨찾기 등록, 좋아요 선택, 항목 고정", names: ["bookmark", "star", "heart", "pin"] },
  { id: "filter", label: "필터 적용", usage: "필터 조건이 하나 이상 적용된 상태", names: ["filter"] },
  { id: "project-menu", label: "홈·프로젝트 메뉴", usage: "홈·대시보드나 프로젝트 목록에서 현재 메뉴", names: ["home", "dashboard", "grid", "folder", "clock"] },
  { id: "admin-menu", label: "일정·관리 메뉴", usage: "점검 일정, 멤버, 권한, 설정, 알림 중 현재 위치", names: ["calendar", "user", "shield-check", "settings", "bell"] },
  { id: "results", label: "결과·안내", usage: "안내, 성공, 주의, 오류를 문구와 함께 강조", names: ["info", "check-circle", "warning", "x-circle"] },
  { id: "work-states", label: "작업 상태", usage: "보류, 비활성, 차단을 문구와 함께 강조", names: ["pause-circle", "minus-circle", "ban"] },
];

/** Whether the name has a Fill drawing, so `<Icon variant="fill">` can be used with it. */
export function supportsFill(name: string): name is FillIconName {
  return fillIconNames.some(item => item === name);
}

/** Every category an icon belongs to, in the filter order. */
export function iconCategoriesOf(name: string): string[] {
  const matched = patternCategories.find((item) => item.pattern.test(name));
  const result = matched ? [matched.label] : [];
  for (const item of listedCategories) {
    if ((item.names as readonly string[]).includes(name)) result.push(item.label);
  }
  return result.length ? result : [fallbackIconCategory];
}

const compact = (value: string) => value.toLowerCase().replace(/\s+/g, "");

export interface IconCatalogItem {
  name: string;
  component: string;
  fillComponent?: string;
}

export function catalogItem(name: IconName) {
  const base = name.split("-").map(part => part[0].toUpperCase() + part.slice(1)).join("");
  return { name, component: base + "Icon", fillComponent: supportsFill(name) ? base + "FillIcon" : undefined };
}

export function iconExample(item: ReturnType<typeof catalogItem>, size: number, form: "outline" | "fill") {
  const { name, component, fillComponent } = item;
  const selected = form === "fill" && fillComponent ? fillComponent : component;
  const label = iconDescriptions[name]?.label;
  return [
    `import { ${selected} } from '@idenflu/idf-ui-react/icons';`,
    "import '@idenflu/idf-ui-react/styles.css';",
    "",
    "export function IconExample() {",
    ...(label ? [`  // 의미를 전달할 때는 label="${label}"을 추가합니다.`] : []),
    `  return <${selected} size={${size}} />;`,
    "}",
  ].join("\n");
}

/** Matches English names, component names, categories and Korean words, ignoring spaces in Korean phrases. */
export function matchesIconQuery(item: IconCatalogItem, query: string) {
  const term = query.trim().toLowerCase();
  if (!term) return true;
  // Short English searches should find pin-column, not the middle of shopping-cart.
  if (/^[a-z]{1,3}$/.test(term)) return item.name.split("-").some(word => word.startsWith(term));
  const description = iconDescriptions[item.name as IconName];
  const fields = [
    item.name,
    item.component,
    ...(item.fillComponent ? [item.fillComponent] : []),
    ...iconCategoriesOf(item.name),
    ...(description ? [description.label, ...description.keywords] : []),
  ];
  if (fields.join(" ").toLowerCase().includes(term)) return true;
  const compactTerm = compact(term);
  return fields.some((field) => compact(field).includes(compactTerm));
}

/** Items shown for a category filter and search term. Each icon appears at most once. */
export function filterIcons<T extends IconCatalogItem>(
  items: readonly T[],
  category: string,
  query: string,
) {
  return items.filter(
    (item) =>
      (category === allIconsCategory || iconCategoriesOf(item.name).includes(category)) &&
      matchesIconQuery(item, query),
  );
}
