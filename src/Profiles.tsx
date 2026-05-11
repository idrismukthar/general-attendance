import React, { useState, useEffect } from 'react';
import { User, Calendar, Trophy, AlertCircle, ArrowLeft, Search } from 'lucide-react';

const API_BASE = "http://localhost:5000/api";

export default function Profiles() {
    const [students, setStudents] = useState<any[]>([]);
    const [attendance, setAttendance] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedStudent, setSelectedStudent] = useState<any>(null);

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

    // Calculate Stats
    const getStats = (studentId: string) => {
        const studentRecords = attendance.filter(a => a.student_id === studentId);
        // Find unique dates school was actually open and attendance was marked (not holiday)
        const uniqueDates = Array.from(new Set(attendance.map(a => a.date))).sort();
        
        let present = 0;
        let absent = 0;
        let currentStreak = 0;
        let maxStreak = 0;

        for (const date of uniqueDates) {
            const record = studentRecords.find(r => r.date === date);
            const globalRecord = attendance.find(a => a.date === date && (a.status === 'HOLIDAY' || a.status === 'END_OF_TERM'));
            
            // If the whole school had a holiday, it doesn't break the streak
            if (globalRecord) {
                continue;
            }

            if (record?.status === 'PRESENT') {
                present++;
                currentStreak++;
                if (currentStreak > maxStreak) maxStreak = currentStreak;
            } else if (record?.status === 'ABSENT') {
                absent++;
                currentStreak = 0; // Streak broken
            } else {
                currentStreak = 0; // Missing record breaks streak
            }
        }

        return { present, absent, maxStreak };
    };

    if (loading) return <div className="p-10 text-center font-bold text-gray-500">Loading Profiles...</div>;

    if (selectedStudent) {
        const stats = getStats(selectedStudent.admission_Number);
        return (
            <div className="p-4 max-w-2xl mx-auto animate-in fade-in zoom-in-95 duration-200">
                <button 
                    onClick={() => setSelectedStudent(null)} 
                    className="flex items-center gap-2 text-blue-600 font-bold mb-6 hover:bg-blue-50 px-4 py-2 rounded-lg transition-colors"
                >
                    <ArrowLeft size={20} /> Back to Directory
                </button>

                <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                    {/* Header Banner */}
                    <div className="h-32 bg-gradient-to-r from-blue-600 to-indigo-700 relative">
                        <div className="absolute -bottom-12 left-8 w-24 h-24 bg-white rounded-full p-1 shadow-lg border-4 border-white">
                            <div className="w-full h-full bg-blue-100 rounded-full flex items-center justify-center overflow-hidden">
                                {selectedStudent.passport ? (
                                    <img src={`/img/${selectedStudent.passport}`} alt="p" className="w-full h-full object-cover" />
                                ) : <User size={40} className="text-blue-400" />}
                            </div>
                        </div>
                    </div>

                    <div className="pt-16 pb-8 px-8">
                        <div className="flex justify-between items-start mb-8">
                            <div>
                                <h1 className="text-3xl font-black text-gray-800 leading-tight">
                                    {selectedStudent.S_name} {selectedStudent.M_name} {selectedStudent.L_name}
                                </h1>
                                <p className="text-gray-500 font-mono text-sm mt-1">{selectedStudent.admission_Number}</p>
                            </div>
                            <span className="bg-blue-100 text-blue-800 font-black px-4 py-2 rounded-lg tracking-widest uppercase">
                                {selectedStudent.class}
                            </span>
                        </div>

                        {/* Stats Grid */}
                        <div className="grid grid-cols-3 gap-4 mb-8">
                            <div className="bg-green-50 rounded-xl p-4 border border-green-100 flex flex-col items-center justify-center text-center">
                                <Calendar className="text-green-500 mb-2" size={24} />
                                <span className="text-3xl font-black text-green-700">{stats.present}</span>
                                <span className="text-xs font-bold text-green-600 uppercase tracking-wider mt-1">Days Present</span>
                            </div>
                            <div className="bg-red-50 rounded-xl p-4 border border-red-100 flex flex-col items-center justify-center text-center">
                                <AlertCircle className="text-red-500 mb-2" size={24} />
                                <span className="text-3xl font-black text-red-700">{stats.absent}</span>
                                <span className="text-xs font-bold text-red-600 uppercase tracking-wider mt-1">Days Absent</span>
                            </div>
                            <div className="bg-amber-50 rounded-xl p-4 border border-amber-100 flex flex-col items-center justify-center text-center">
                                <Trophy className="text-amber-500 mb-2" size={24} />
                                <span className="text-3xl font-black text-amber-700">{stats.maxStreak}</span>
                                <span className="text-xs font-bold text-amber-600 uppercase tracking-wider mt-1">Max Streak</span>
                            </div>
                        </div>

                        {/* Personal Info Grid */}
                        <h3 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">Personal Information</h3>
                        <div className="grid grid-cols-2 gap-y-4 gap-x-8 text-sm">
                            <div>
                                <p className="text-gray-500 text-xs font-bold uppercase mb-1">Gender</p>
                                <p className="font-bold text-gray-800">{selectedStudent.gender || 'Not specified'}</p>
                            </div>
                            <div>
                                <p className="text-gray-500 text-xs font-bold uppercase mb-1">Date of Birth</p>
                                <p className="font-bold text-gray-800">{selectedStudent.dob || 'Not specified'}</p>
                            </div>
                            <div>
                                <p className="text-gray-500 text-xs font-bold uppercase mb-1">Department</p>
                                <p className="font-bold text-gray-800">{selectedStudent.department || 'Not specified'}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const filteredStudents = students.filter(s => {
        const full = `${s.S_name} ${s.M_name} ${s.L_name} ${s.admission_Number} ${s.class}`.toLowerCase();
        return full.includes(searchTerm.toLowerCase());
    });

    return (
        <div className="p-4 max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-black text-blue-900">Student Directory</h2>
                <div className="relative w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input 
                        type="text" 
                        placeholder="Search students..." 
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-200 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all font-bold text-sm"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredStudents.map(student => (
                    <div 
                        key={student.admission_Number} 
                        onClick={() => setSelectedStudent(student)}
                        className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex items-center gap-4 cursor-pointer hover:shadow-md hover:border-blue-200 transition-all group"
                    >
                        <div className="w-14 h-14 bg-blue-50 rounded-full flex-shrink-0 flex items-center justify-center overflow-hidden border border-blue-100 group-hover:border-blue-300 transition-colors">
                            {student.passport ? (
                                <img src={`/img/${student.passport}`} alt="p" className="w-full h-full object-cover" />
                            ) : <User size={24} className="text-blue-300" />}
                        </div>
                        <div className="overflow-hidden">
                            <h3 className="font-bold text-gray-800 truncate text-sm">
                                {student.S_name} {student.L_name}
                            </h3>
                            <p className="text-xs font-mono text-gray-400 mt-0.5">{student.admission_Number}</p>
                            <span className="inline-block mt-1 bg-gray-100 text-gray-600 text-[10px] px-2 py-0.5 rounded font-bold uppercase">
                                {student.class}
                            </span>
                        </div>
                    </div>
                ))}
                {filteredStudents.length === 0 && (
                    <div className="col-span-full py-12 text-center text-gray-400 font-bold">
                        No students found matching your search.
                    </div>
                )}
            </div>
        </div>
    );
}
