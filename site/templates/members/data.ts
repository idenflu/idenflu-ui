export type Organization = { id: string; name: string; parent: string | null };
export type Role = "owner" | "manager" | "staff" | "viewer";
export type Workplace = "head" | "factory" | "remote";
export type Status = "active" | "invited" | "suspended";
export type Member = {
  id: string;
  name: string;
  email: string;
  organization: string;
  role: Role;
  workplace: Workplace;
  status: Status;
  phone: string;
  joinedAt: string;
  lastSeenAt: string | null;
};

export const roles: Record<Role, string> = { owner: "전체 관리자", manager: "조직 관리자", staff: "일반 구성원", viewer: "조회 전용" };
export const workplaces: Record<Workplace, string> = { head: "본사", factory: "성수 공장", remote: "재택" };
export const statuses: Record<Status, string> = { active: "이용 중", invited: "초대 대기", suspended: "이용 중지" };
export const toOptions = <T extends string>(names: Record<T, string>) =>
  (Object.entries(names) as [T, string][]).map(([value, label]) => ({ value, label }));

export const organizations: Organization[] = [
  { id: "company", name: "한결제작소", parent: null },
  { id: "product", name: "제품본부", parent: "company" },
  { id: "design", name: "디자인팀", parent: "product" },
  { id: "platform", name: "플랫폼개발팀", parent: "product" },
  { id: "quality", name: "품질관리팀", parent: "product" },
  { id: "business", name: "사업본부", parent: "company" },
  { id: "sales", name: "영업팀", parent: "business" },
  { id: "support", name: "고객지원팀", parent: "business" },
  { id: "management", name: "경영지원실", parent: "company" },
  { id: "partnership", name: "제휴준비팀", parent: "business" },
];

const names = [
  "김서연", "이도현", "박하은", "최준서", "정유진", "강민재", "조수아", "윤지호", "장예은", "임건우", "한소희", "오태윤",
  "서나연", "신우진", "권지안", "황시우", "안채원", "송현우", "류다인", "홍준혁", "전서윤", "고은찬", "문가영", "양승현",
  "배지훈", "백유나", "허정민", "남도윤", "심하린", "노태경", "하지원", "곽민서", "성재윤", "차은서", "주원석", "우가은",
];
const letters = [
  "seoyeon.kim", "dohyun.lee", "haeun.park", "junseo.choi", "yujin.jung", "minjae.kang", "sua.cho", "jiho.yoon", "yeeun.jang", "gunwoo.lim", "sohee.han", "taeyun.oh",
  "nayeon.seo", "woojin.shin", "jian.kwon", "siwoo.hwang", "chaewon.ahn", "hyunwoo.song", "dain.ryu", "junhyuk.hong", "seoyun.jeon", "eunchan.ko", "gayoung.moon", "seunghyun.yang",
  "jihoon.bae", "yuna.baek", "jungmin.heo", "doyun.nam", "harin.shim", "taekyung.noh", "jiwon.ha", "minseo.kwak", "jaeyun.sung", "eunseo.cha", "wonseok.joo", "gaeun.woo",
];
const places = ["company", "product", "business", "management", "design", "platform", "quality", "sales", "support", "platform", "design", "sales"];
const two = (value: number) => String(value).padStart(2, "0");

export const members: Member[] = names.map((name, index) => {
  const status: Status = index % 13 === 9 ? "invited" : index % 11 === 7 ? "suspended" : "active";
  return {
    id: `M-${1001 + index}`,
    name,
    email: `${letters[index]}@hangyeol.example`,
    organization: places[index % places.length],
    role: index === 0 ? "owner" : index < 4 ? "manager" : index % 9 === 5 ? "viewer" : "staff",
    workplace: places[index % places.length] === "quality" ? "factory" : index % 8 === 6 ? "remote" : "head",
    status,
    phone: `010-${3100 + index * 37}-${5200 + index * 53}`,
    joinedAt: `202${3 + (index % 4)}-${two(1 + ((index * 5) % 12))}-${two(1 + ((index * 7) % 28))}`,
    lastSeenAt: status === "invited" ? null : `2026-12-${two(25 - (index % 9))} ${two(9 + (index % 9))}:${two((index * 17) % 60)}`,
  };
});
