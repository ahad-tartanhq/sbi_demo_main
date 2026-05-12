import { markRmNudgeEventRead, type RmNudgeEvent } from "@/lib/hrmsSync";
import { resolveRmNudgeResumeKind } from "@/lib/rmNudgeResume";
import { getInProgressHubRecords, isSalaryHubJourneyRecord, type EmployeeHubJourneyRecord } from "@/lib/employeeJourneyHub";

export type EmployeeResumeTarget = {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  journey?: string;
};

export type PerformRmNudgeResumeDeps = {
  employeeId: string;
  currentEmployee: EmployeeResumeTarget | null;
  onNavigateToOrders: () => void;
  onContinueHubJourney?: (record: EmployeeHubJourneyRecord) => void;
  onResumeFromNudge?: (emp: EmployeeResumeTarget, startStepId?: string | null) => void;
};

/** Marks the nudge read, then routes the employee to the right resume surface (hub, journey, or orders). */
export function performRmNudgeResume(ev: RmNudgeEvent, deps: PerformRmNudgeResumeDeps): void {
  markRmNudgeEventRead(ev.id);
  const kind = resolveRmNudgeResumeKind(ev.journeyCategory);
  if (kind === "my_journey_status") {
    deps.onNavigateToOrders();
    return;
  }
  const salaryRecs = getInProgressHubRecords(deps.employeeId).filter(isSalaryHubJourneyRecord);
  if (salaryRecs.length > 0 && deps.onContinueHubJourney) {
    deps.onContinueHubJourney(salaryRecs[0]);
    return;
  }
  if (deps.currentEmployee && deps.onResumeFromNudge) {
    deps.onResumeFromNudge(deps.currentEmployee, ev.resumeStartStepId ?? null);
  }
}
