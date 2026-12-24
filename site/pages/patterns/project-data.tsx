// Sample projects and status rules shared by the project screens. Copied examples include
// the declarations they use, so the copied file needs no other local file.
import type { ChipColor } from "@idenflu/idf-ui-react";

export type Project = { id: string; name: string; team: string; owner: string; status: string; due: string };

export const sampleProjects: Project[] = [
  { id: "PRJ-001", name: "디자인 시스템 v2", team: "프로덕트 디자인", owner: "김민수", status: "진행 중", due: "2026-11-12" },
  { id: "PRJ-002", name: "모바일 앱 온보딩", team: "프로덕트 디자인", owner: "이서연", status: "검토 중", due: "2026-11-16" },
  { id: "PRJ-003", name: "파트너 포털", team: "플랫폼 개발", owner: "박지훈", status: "진행 중", due: "2026-11-20" },
  { id: "PRJ-004", name: "브랜드 가이드 개편", team: "브랜드 디자인", owner: "정수빈", status: "준비 중", due: "2026-11-24" },
  { id: "PRJ-005", name: "고객 피드백 분석", team: "프로덕트 디자인", owner: "이서연", status: "완료", due: "2026-11-05" },
  { id: "PRJ-006", name: "파일 공유 개선", team: "플랫폼 개발", owner: "박지훈", status: "진행 중", due: "2026-11-25" },
  { id: "PRJ-007", name: "접근성 점검", team: "프로덕트 디자인", owner: "김민수", status: "검토 중", due: "2026-11-18" },
  { id: "PRJ-008", name: "연간 캠페인 준비", team: "브랜드 디자인", owner: "정수빈", status: "준비 중", due: "2026-12-02" },
  { id: "PRJ-009", name: "결제 흐름 개선", team: "플랫폼 개발", owner: "박지훈", status: "검토 중", due: "2026-12-04" },
  { id: "PRJ-010", name: "알림 센터 정비", team: "플랫폼 개발", owner: "최유진", status: "준비 중", due: "2026-12-08" },
  { id: "PRJ-011", name: "운영 대시보드", team: "플랫폼 개발", owner: "최유진", status: "진행 중", due: "2026-12-10" },
  { id: "PRJ-012", name: "검색 경험 개선", team: "프로덕트 디자인", owner: "김민수", status: "준비 중", due: "2026-12-15" },
  { id: "PRJ-013", name: "API 콘솔", team: "플랫폼 개발", owner: "박지훈", status: "완료", due: "2026-10-30" },
  { id: "PRJ-014", name: "브랜드 자산 정리", team: "브랜드 디자인", owner: "정수빈", status: "진행 중", due: "2026-12-18" },
];

export const statusOptions = ["준비 중", "진행 중", "검토 중", "완료"].map((value) => ({ value, label: value }));

export const statusColor = (status: string): ChipColor =>
  status === "완료" ? "success" : status === "준비 중" ? "neutral" : "info";
