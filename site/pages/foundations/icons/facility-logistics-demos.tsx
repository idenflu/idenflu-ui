import * as React from "react";
import { Chip, Segmented, type ChipProps } from "@idenflu/idf-ui-react";
import { ActivityIcon, PreventiveMaintenanceIcon, FaultIcon, EmergencyStopIcon, ConveyorBeltIcon, AgvIcon, SorterIcon } from "@idenflu/idf-ui-react/icons";
import { Icon } from "@idenflu/idf-ui-react/icons/dynamic";
import type { IconName } from "@idenflu/idf-ui-react/icons/names";
import { ExampleFrame } from "../../../components/ExampleFrame";
import { Section } from "../../../components/Section";
import { facilityLogisticsIconGroups, iconDescriptions } from "./icon-catalog";

const comparisons: readonly { label: string; items: readonly { name: IconName; note: string }[] }[] = [
  { label: "설비 전체와 이송 방식", items: [{ name: "conveyor", note: "컨베이어 설비" }, { name: "conveyor-belt", note: "벨트형 세부 유형" }] },
  { label: "물품과 작업", items: [{ name: "package", note: "상자·화물" }, { name: "packing", note: "포장 작업" }] },
  { label: "화살표 방향", items: [{ name: "inbound", note: "상자로 들어옴" }, { name: "outbound", note: "상자에서 나감" }] },
  { label: "주행 방식", items: [{ name: "agv", note: "유도선을 따라 주행" }, { name: "amr", note: "주변을 감지해 주행" }] },
  { label: "장비와 작업", items: [{ name: "sorter", note: "자동 분류기" }, { name: "sorting", note: "분류 작업" }] },
  { label: "체인과 벨트", items: [{ name: "conveyor-chain", note: "끊긴 체인 선" }, { name: "conveyor-belt", note: "이어진 벨트 선" }] },
];

type EquipmentStatus = "running" | "maintenance" | "fault" | "stopped";
const equipmentStatuses: Record<EquipmentStatus, { label: string; color: NonNullable<ChipProps["color"]>; icon: React.ReactNode }> = {
  running: { label: "가동", color: "success", icon: <ActivityIcon /> },
  maintenance: { label: "예방 정비", color: "warning", icon: <PreventiveMaintenanceIcon /> },
  fault: { label: "고장", color: "danger", icon: <FaultIcon /> },
  stopped: { label: "비상 정지", color: "danger", icon: <EmergencyStopIcon /> },
};
const equipment: readonly { id: string; name: string; icon: React.ReactNode }[] = [
  { id: "cv-101", name: "입고 벨트 컨베이어", icon: <ConveyorBeltIcon size={20} /> },
  { id: "agv-02", name: "AGV 2호기", icon: <AgvIcon size={20} /> },
  { id: "st-01", name: "출고 소터", icon: <SorterIcon size={20} /> },
];

const equipmentStatusExample = `import { useState, type ReactNode } from 'react';
import { Chip, Segmented, type ChipProps } from '@idenflu/idf-ui-react';
import { ActivityIcon, PreventiveMaintenanceIcon, FaultIcon, EmergencyStopIcon, AgvIcon, InboundIcon, OutboundIcon } from '@idenflu/idf-ui-react/icons';
import '@idenflu/idf-ui-react/styles.css';

type Status = 'running' | 'maintenance' | 'fault' | 'stopped';
const statuses: Record<Status, { label: string; color: NonNullable<ChipProps["color"]>; icon: ReactNode }> = {
  running: { label: '가동', color: 'success', icon: <ActivityIcon /> },
  maintenance: { label: '예방 정비', color: 'warning', icon: <PreventiveMaintenanceIcon /> },
  fault: { label: '고장', color: 'danger', icon: <FaultIcon /> },
  stopped: { label: '비상 정지', color: 'danger', icon: <EmergencyStopIcon /> },
};

export function EquipmentStatusExample() {
  const [status, setStatus] = useState<Status>('running');
  const current = statuses[status];
  return <div style={{ display: 'grid', gap: 12 }}>
    <Segmented label="AGV 2호기 상태" value={status}
      onValueChange={value => setStatus(value as Status)}
      options={Object.entries(statuses).map(([value, item]) => ({ value, label: item.label }))} />
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      {/* 설비 종류는 상태와 관계없이 같은 아이콘을 사용합니다. */}
      <AgvIcon size={20} />
      <strong>AGV 2호기</strong>
      <Chip color={current.color} variant={status === 'stopped' ? 'fill' : 'soft'}>
        {current.icon}{current.label}
      </Chip>
    </div>
    <p style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
      <InboundIcon />입고 12건
      <OutboundIcon />출고 8건
    </p>
  </div>;
}`;

export function FacilityLogisticsIconDemos() {
  const [status, setStatus] = React.useState<EquipmentStatus>("running");
  const current = equipmentStatuses[status];
  return (
    <>
      <Section
        id="icon-facility-logistics-additions"
        title="설비·물류 아이콘 32종"
        description="부품·자동화 설비·컨베이어·물류 장비·물류 작업·설비 관리를 구분합니다. 각 아이콘을 16px과 24px으로 나란히 비교할 수 있습니다."
      >
        <div className="site-icon-expansion-groups">
          {facilityLogisticsIconGroups.map((group) => (
            <section
              className="site-icon-expansion-group"
              key={group.id}
              aria-label={group.label}
              data-icon-group={group.id}
            >
              <header>
                <h3 className="site-example-title">{group.label}</h3>
                <p className="site-caption">{group.description}</p>
              </header>
              <ul className="site-icon-expansion-list">
                {group.names.map((name) => (
                  <li key={name} data-icon-name={name}>
                    <span className="site-row">
                      <Icon name={name} size={16} />
                      <Icon name={name} size={24} />
                    </span>
                    <code>{name}</code>
                    <span className="site-caption">{iconDescriptions[name]?.label}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Section>
      <Section
        id="icon-facility-logistics-comparisons"
        title="헷갈리기 쉬운 설비·물류 아이콘"
        description="기존 아이콘과 세부 유형, 방향만 다른 작업을 같은 크기로 비교합니다. 작은 크기에서는 아이콘 옆에 이름을 함께 표시하세요."
      >
        <div className="site-icon-expansion-groups">
          {comparisons.map((pair) => (
            <section className="site-icon-expansion-group" key={pair.label} aria-label={pair.label}>
              <h3 className="site-example-title">{pair.label}</h3>
              <ul className="site-icon-expansion-list">
                {pair.items.map((item) => (
                  <li key={item.name} data-icon-name={item.name}>
                    <span className="site-row">
                      <Icon name={item.name} size={16} />
                      <Icon name={item.name} size={24} />
                    </span>
                    <code>{item.name}</code>
                    <span className="site-caption">{item.note}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </Section>
      <Section
        id="icon-facility-status"
        title="설비 종류와 가동 상태"
        description="설비 아이콘은 종류만 나타냅니다. 가동·정비·고장·정지는 칩의 문구와 색으로 따로 표시하므로 상태를 바꿔도 설비 아이콘은 그대로 유지됩니다."
      >
        <ExampleFrame language="tsx" label="설비 상태 아이콘 예시 코드" maxHeight={480} code={equipmentStatusExample}>
          <Segmented
            label="예제 설비 상태"
            value={status}
            onValueChange={(value) => setStatus(value as EquipmentStatus)}
            options={(Object.keys(equipmentStatuses) as EquipmentStatus[]).map((value) => ({
              value,
              label: equipmentStatuses[value].label,
            }))}
          />
          <ul className="site-icon-expansion-list" aria-label="설비 상태 예시">
            {equipment.map((item) => (
              <li key={item.id} data-equipment={item.id}>
                <span className="site-row">
                  {item.icon}
                  <strong>{item.name}</strong>
                </span>
                <Chip color={current.color} variant={status === "stopped" ? "fill" : "soft"}>
                  {current.icon}
                  {current.label}
                </Chip>
              </li>
            ))}
          </ul>
          <p role="status" className="component-helper">
            {equipment.length}개 설비 · {current.label}
          </p>
        </ExampleFrame>
      </Section>
    </>
  );
}
