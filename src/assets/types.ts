export interface Student {
    admission_Number: number;
    S_name: string;
    M_name: string;
    L_name: string;
    class: string;
    passport: string;
}

export interface AttendanceRecord {
    [admission_Number: number]: 'PRESENT' | 'ABSENT' | null;
}