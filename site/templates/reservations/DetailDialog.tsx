import { Button, DescriptionList, DescriptionListItem, Dialog, DialogActions, DialogContent, DialogTitle } from "@idenflu/idf-ui-react";
import { useLast } from "../shared/hooks";
import { facilityOf, me, type Reservation } from "./data";
import { dayLabel, timeLabel } from "./rules";

/** 바꿀 수 없는 예약의 내용입니다. 시간을 조율할 사람을 확인할 때 엽니다. */
export function DetailDialog({ reservation, onClose }: { reservation: Reservation | null; onClose: () => void }) {
  const shown = useLast(reservation);
  return (
    <Dialog open={reservation !== null} size={440} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogTitle>{shown?.purpose}</DialogTitle>
      <DialogContent>
        {shown && (
          <div className="app-stack">
            <DescriptionList labelPosition="left">
              <DescriptionListItem label="시설">{facilityOf(shown.facility).name} · {facilityOf(shown.facility).floor}</DescriptionListItem>
              <DescriptionListItem label="시간"><span className="app-number">{dayLabel(shown.date)} {timeLabel(shown)}</span></DescriptionListItem>
              <DescriptionListItem label="예약자">{shown.owner}</DescriptionListItem>
              <DescriptionListItem label="인원">{shown.people}명</DescriptionListItem>
            </DescriptionList>
            {shown.owner === me && <p className="app-note">이미 시작한 예약은 바꾸거나 취소할 수 없습니다.</p>}
          </div>
        )}
      </DialogContent>
      <DialogActions><Button variant="outline" color="secondary" onClick={onClose}>닫기</Button></DialogActions>
    </Dialog>
  );
}
