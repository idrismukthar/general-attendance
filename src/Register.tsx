import React, { useState, useEffect } from 'react';

const API_BASE = "http://localhost:5000/api";

export default function Register() {
    const [students, setStudents] = useState<any[]>([]);
    const [attendance, setAttendance] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        Promise.all([
            fetch(`${API_BASE}/students`).then(res => res.json()),
            fetch(`${API_BASE}/attendance-all`).then(res => res.json())
        ]).then(([studentsData, attendanceData]) => {
            setStudents(studentsData);
            setAttendance(attendanceData);
            setLoading(false);
        });
    }, []);

    if (loading) return <div className="p-10 text-center font-bold text-gray-500">Loading Register...</div>;

    // Grouping Students
    // Male and Female. Then by Class. Then sort alphabetically by S_name.
    const males = students.filter(s => s.gender?.toUpperCase() === 'MALE' || s.gender?.toUpperCase() === 'M');
    const females = students.filter(s => s.gender?.toUpperCase() === 'FEMALE' || s.gender?.toUpperCase() === 'F');

    const sortStudents = (st: any[]) => {
        return st.sort((a, b) => {
            const classA = a.class || '';
            const classB = b.class || '';
            if (classA !== classB) return classA.localeCompare(classB);
            const nameA = (a.S_name || '').toLowerCase();
            const nameB = (b.S_name || '').toLowerCase();
            return nameA.localeCompare(nameB);
        });
    };

    const sortedMales = sortStudents([...males]);
    const sortedFemales = sortStudents([...females]);

    // Calculate Weeks
    const getMonday = (d: Date) => {
        const date = new Date(d);
        const day = date.getDay();
        const diff = date.getDate() - day + (day === 0 ? -6 : 1);
        return new Date(date.setDate(diff));
    };

    const formatWeekLabel = (weekNum: number, startStr: string, endStr: string) => {
        const format = (d: Date, showYear: boolean) => {
            const day = d.getDate();
            const suffix = ["th", "st", "nd", "rd"][(day % 10 > 3 ? 0 : day % 10) - (day % 100 - day % 10 === 10 ? day % 10 : 0)] || "th";
            const month = d.toLocaleString('default', { month: 'short' }).toLowerCase();
            const year = d.getFullYear();
            return `${day}${suffix} ${month}${showYear ? ` ${year}` : ''}`;
        };
        return `Week ${weekNum} (${format(new Date(startStr), false)} - ${format(new Date(endStr), true)})`;
    };

    let weeks: { label: string, dates: string[] }[] = [];
    if (attendance.length > 0) {
        const minDateStr = attendance.reduce((min, p) => p.date < min ? p.date : min, attendance[0].date);
        const maxDateStr = attendance.reduce((max, p) => p.date > max ? p.date : max, attendance[0].date);

        let currentMonday = getMonday(new Date(minDateStr));
        const endMonday = getMonday(new Date(maxDateStr));

        let weekNum = 1;
        while (currentMonday <= endMonday) {
            const datesInWeek = [];
            for (let i = 0; i < 5; i++) { // Monday to Friday
                const d = new Date(currentMonday);
                d.setDate(d.getDate() + i);
                datesInWeek.push(d.toISOString().split('T')[0]);
            }
            weeks.push({ label: formatWeekLabel(weekNum, datesInWeek[0], datesInWeek[4]), dates: datesInWeek });

            // next week
            currentMonday.setDate(currentMonday.getDate() + 7);
            weekNum++;
        }
    } else {
        // Default to current week if no attendance yet
        const currentMonday = getMonday(new Date());
        const datesInWeek = [];
        for (let i = 0; i < 5; i++) {
            const d = new Date(currentMonday);
            d.setDate(d.getDate() + i);
            datesInWeek.push(d.toISOString().split('T')[0]);
        }
        weeks.push({ label: formatWeekLabel(1, datesInWeek[0], datesInWeek[4]), dates: datesInWeek });
    }

    const renderStudentRow = (student: any, isFemale: boolean) => {
        const fullName = [student.S_name, student.M_name, student.L_name].filter(Boolean).join(' ');
        return (
            <tr key={student.admission_Number} className="border-b border-gray-200 hover:bg-gray-50 transition-colors">
                <td className={`p-1 px-2 text-sm font-bold ${isFemale ? 'text-red-600' : 'text-blue-900'} whitespace-nowrap sticky left-0 bg-white z-10 border-r`}>
                    {fullName}
                    <span className="ml-2 text-[9px] bg-gray-100 text-gray-500 px-1 py-0.5 rounded uppercase">{student.class}</span>
                </td>
                <td className="p-1 px-2 text-xs text-gray-500 font-mono border-r-2 whitespace-nowrap bg-white">{student.admission_Number}</td>

                {weeks.map((week, wIdx) => (
                    <React.Fragment key={wIdx}>
                        {week.dates.map(date => {
                            const record = attendance.find(a => a.student_id === student.admission_Number && a.date === date);
                            return (
                                <td key={date} className="p-0.5 text-center border-r border-gray-100 w-8 min-w-[32px] max-w-[32px] text-base">
                                    {record?.status === 'PRESENT' && <span className="text-green-500 font-black">✓</span>}
                                    {record?.status === 'ABSENT' && <span className="text-red-500 font-black">✗</span>}
                                    {record?.status === 'HOLIDAY' && <span className="text-blue-500 font-black">H</span>}
                                    {record?.status === 'END_OF_TERM' && <span className="text-purple-500 font-black">E</span>}
                                </td>
                            );
                        })}
                        <td className="border-r-2 border-gray-300 bg-gray-50 min-w-[8px]"></td> {/* Week separator */}
                    </React.Fragment>
                ))}
            </tr>
        );
    };

    return (
        <div className="p-4 overflow-x-auto">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden w-fit">
                <table className="text-left border-collapse">
                    <thead>
                        {/* Week Headers */}
                        <tr className="bg-blue-50 border-b-2 border-blue-200">
                            <th className="p-2 px-2 font-black text-sm text-blue-900 sticky left-0 z-20 bg-blue-50 border-r min-w-[200px]" rowSpan={2}>STUDENT NAME</th>
                            <th className="p-2 px-2 font-bold text-blue-800 text-[10px] border-r-2" rowSpan={2}>ADMIN NO</th>
                            {weeks.map((week, idx) => (
                                <th key={idx} colSpan={6} className="p-1 text-center text-sm font-bold text-blue-900 border-r-2 border-blue-200">
                                    {week.label}
                                </th>
                            ))}
                        </tr>
                        {/* Day Headers */}
                        <tr className="bg-gray-100 border-b-2 border-gray-300">
                            {weeks.map((week, wIdx) => (
                                <React.Fragment key={wIdx}>
                                    <th className="w-8 min-w-[32px] max-w-[32px] p-1 text-center text-[10px] font-bold text-gray-600 border-r border-gray-200">M</th>
                                    <th className="w-8 min-w-[32px] max-w-[32px] p-1 text-center text-[10px] font-bold text-gray-600 border-r border-gray-200">T</th>
                                    <th className="w-8 min-w-[32px] max-w-[32px] p-1 text-center text-[10px] font-bold text-gray-600 border-r border-gray-200">W</th>
                                    <th className="w-8 min-w-[32px] max-w-[32px] p-1 text-center text-[10px] font-bold text-gray-600 border-r border-gray-200">TH</th>
                                    <th className="w-8 min-w-[32px] max-w-[32px] p-1 text-center text-[10px] font-bold text-gray-600 border-r border-gray-200">F</th>
                                    <th className="bg-gray-200 border-r-2 border-gray-300 min-w-[8px]"></th>
                                </React.Fragment>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {/* MALE SECTION */}
                        <tr className="bg-blue-900 text-white">
                            <td colSpan={weeks.length * 6 + 2} className="p-1 px-2 text-xs font-black tracking-widest sticky left-0">MALE STUDENTS</td>
                        </tr>
                        {sortedMales.map(student => renderStudentRow(student, false))}

                        {/* FEMALE SECTION */}
                        <tr className="bg-red-700 text-white border-t-2 border-white">
                            <td colSpan={weeks.length * 6 + 2} className="p-1 px-2 text-xs font-black tracking-widest sticky left-0">FEMALE STUDENTS</td>
                        </tr>
                        {sortedFemales.map(student => renderStudentRow(student, true))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
