import type { JourneyType } from "@/app/context/stepDefinitions";

const SALARY_JOURNEY_MAP: Record<string, JourneyType> = {
    ntb: "ntb",
    "ntb-no-parents": "ntb",
    "etb-nk": "etb-nk",
    etb: "etb",
};

export function resolveSalaryJourneyType(journeyKey?: string | null): JourneyType {
    if (!journeyKey) return "ntb";
    return SALARY_JOURNEY_MAP[journeyKey] ?? "ntb";
}

export type PortalSalaryEmployeeShape = {
    id: string;
    name?: string;
    email?: string;
    phone?: string;
    journey?: string;
    dob?: string;
    pan?: string;
    fatherName?: string;
    motherName?: string;
    currentAddress?: string;
    income?: string;
    state?: string;
    jobLocationCity?: string;
    jobLocationPincode?: string;
    department?: string;
    grade?: string;
    bankName?: string;
    bankAccountNumber?: string;
    bankIfscCode?: string;
    bankBranch?: string;
};

export function buildPortalSalaryPrefilled(emp: PortalSalaryEmployeeShape | null | undefined): Record<string, unknown> {
    if (!emp) return {};
    const nameParts = (emp.name || "").trim().split(/\s+/);
    return {
        employeeId: emp.id,
        name: emp.name,
        firstName: nameParts[0] || "",
        lastName: nameParts.slice(1).join(" ") || "",
        email: emp.email,
        mobileNumber: emp.phone,
        phone: emp.phone,
        dob: emp.dob,
        pan: emp.pan,
        fatherName: emp.fatherName,
        motherName: emp.motherName,
        currentAddress: emp.currentAddress,
        income: emp.income,
        state: emp.state,
        city: emp.jobLocationCity,
        pincode: emp.jobLocationPincode,
        department: emp.department,
        grade: emp.grade,
        bankName: emp.bankName,
        bankAccountNumber: emp.bankAccountNumber,
        bankIfscCode: emp.bankIfscCode,
        bankBranch: emp.bankBranch,
    };
}
