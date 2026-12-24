import * as React from "react";
import {
  Box,
  Button,
  Card,
  DataGrid,
  EmptyState,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHeader,
  TableHeaderCell,
  TableRow,
  type DataGridColumn,
} from "@idenflu/idf-ui-react";
import { CalendarIcon } from "@idenflu/idf-ui-react/icons";

type Inspection = { id: string; name: string; owner: string };
const inspections: Inspection[] = [
  { id: "belt", name: "벨트 장력 점검", owner: "김민수" },
  { id: "motor", name: "모터 온도 점검", owner: "이서연" },
];
const columns: DataGridColumn<Inspection>[] = [
  { id: "name", header: "점검 이름", accessor: (row) => row.name },
  { id: "owner", header: "담당자", accessor: (row) => row.owner },
];

export function EmptyTableDemo() {
  const [rows, setRows] = React.useState<Inspection[]>([]);
  return (
    <Box display="grid" gap={24}>
      <TableContainer label="점검 이력">
        <Table style={{ minWidth: 0 }}>
          <TableHeader>
            <TableRow>
              <TableHeaderCell>점검 이름</TableHeaderCell>
              <TableHeaderCell>담당자</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell colSpan={2}>
                <EmptyState
                  size="sm"
                  titleAs="p"
                  title="점검 이력이 없습니다"
                  description="점검을 완료하면 이력이 쌓입니다."
                />
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
      {rows.length ? (
        <DataGrid label="점검 일정" rows={rows} columns={columns} getRowId={(row) => row.id} />
      ) : (
        <Card>
          <EmptyState
            size="sm"
            icon={<CalendarIcon />}
            title="등록된 점검 일정이 없습니다"
            description="일정을 등록하면 표로 표시합니다."
            actions={<Button onClick={() => setRows(inspections)}>예시 일정 등록</Button>}
          />
        </Card>
      )}
    </Box>
  );
}

export const tableCode = `import { useState } from 'react';
import {
  Box, Button, Card, DataGrid, EmptyState, Table, TableBody, TableCell,
  TableContainer, TableHeader, TableHeaderCell, TableRow, type DataGridColumn,
} from '@idenflu/idf-ui-react';
import { CalendarIcon } from '@idenflu/idf-ui-react/icons';

type Inspection = { id: string; name: string; owner: string };
const inspections: Inspection[] = [
  { id: 'belt', name: '벨트 장력 점검', owner: '김민수' },
  { id: 'motor', name: '모터 온도 점검', owner: '이서연' },
];
const columns: DataGridColumn<Inspection>[] = [
  { id: 'name', header: '점검 이름', accessor: row => row.name },
  { id: 'owner', header: '담당자', accessor: row => row.owner },
];

export function EmptyTables() {
  const [rows, setRows] = useState<Inspection[]>([]);
  return (
    <Box display="grid" gap={24}>
      <TableContainer label="점검 이력">
        <Table style={{ minWidth: 0 }}>
          <TableHeader>
            <TableRow><TableHeaderCell>점검 이름</TableHeaderCell><TableHeaderCell>담당자</TableHeaderCell></TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell colSpan={2}>
                <EmptyState size="sm" titleAs="p" title="점검 이력이 없습니다"
                            description="점검을 완료하면 이력이 쌓입니다." />
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>

      {rows.length ? (
        <DataGrid label="점검 일정" rows={rows} columns={columns} getRowId={row => row.id} />
      ) : (
        <Card>
          <EmptyState size="sm" icon={<CalendarIcon />} title="등록된 점검 일정이 없습니다"
                      description="일정을 등록하면 표로 표시합니다."
                      actions={<Button onClick={() => setRows(inspections)}>예시 일정 등록</Button>} />
        </Card>
      )}
    </Box>
  );
}`;
