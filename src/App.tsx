import React, { useState, useEffect } from 'react';
import { Check, X, Calendar as CalendarIcon, User, List, ClipboardCheck, Settings as SettingsIcon } from 'lucide-react';
import Register from './Register';
import Settings from './Settings';
import Profiles from './Profiles';

const API_BASE = "http://localhost:5000/api";

export default function App() {
    const [activeTab, setActiveTab] = useState<'attendance'|'register'|'settings'|'profiles'>('attendance');
    const [students, setStudents] = useState([]);
    const [attendance, setAttendance] = useState<Record<string, string>>({});
    const [markedFeedback, setMarkedFeedback] = useState<Record<string, string>>({});
    const [schoolDays, setSchoolDays] = useState(0);
    // Helper to get today's date or the last Friday if today is weekend
    const getInitialDate = () => {
        const d = new Date();
        const day = d.getDay();
        if (day === 0) d.setDate(d.getDate() - 2); // Sunday -> Friday
        else if (day === 6) d.setDate(d.getDate() - 1); // Saturday -> Friday
        return d.toISOString().split('T')[0];
    };

    // Helper to check if a date string is a weekday
    const isWeekday = (dateString: string) => {
        const day = new Date(dateString).getDay();
        return day !== 0 && day !== 6;
    };

    const [selectedDate, setSelectedDate] = useState(getInitialDate());
    const [isEditing, setIsEditing] = useState(false);
    const todayDate = new Date().toISOString().split('T')[0];

    const formatDateWithSuffix = (dateStr: string) => {
        if (!dateStr) return '';
        // Add time to avoid timezone issues when parsing
        const d = new Date(dateStr + "T00:00:00");
        const day = d.getDate();
        const suffix = ["th", "st", "nd", "rd"][(day % 10 > 3 ? 0 : day % 10) - (day % 100 - day % 10 === 10 ? day % 10 : 0)] || "th";
        const dayName = d.toLocaleString('default', { weekday: 'long' });
        const monthName = d.toLocaleString('default', { month: 'long' });
        const year = d.getFullYear();
        return `${dayName}, ${day}${suffix} ${monthName} ${year}`;
    };

    const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const newDate = e.target.value;
        if (!newDate) return;
        
        if (!isWeekday(newDate)) {
            alert("Attendance can only be marked on weekdays (Monday - Friday).");
            return;
        }
        setSelectedDate(newDate);
        setIsEditing(false);
    };

    // Load students and their status for the selected date
    useEffect(() => {
        if (activeTab === 'attendance') {
            fetch(`${API_BASE}/students`).then(res => res.json()).then(setStudents);
            fetch(`${API_BASE}/attendance/${selectedDate}`)
                .then(res => res.json())
                .then(data => {
                    const mapped = data.reduce((acc: any, curr: any) => ({ ...acc, [curr.student_id]: curr.status }), {});
                    setAttendance(mapped);
                });
            fetch(`${API_BASE}/attendance/summary/days`)
                .then(res => res.json())
                .then(data => setSchoolDays(data.count || 0));
        }
    }, [selectedDate, activeTab]);

    const markAttendance = async (studentId: string, status: string) => {
        // Show temporary feedback
        setMarkedFeedback(prev => ({ ...prev, [studentId]: status }));

        // Save to DB immediately
        await fetch(`${API_BASE}/attendance`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ student_id: studentId, date: selectedDate, status })
        });

        // After 800ms, update main attendance state which hides the student
        setTimeout(() => {
            setAttendance(prev => ({ ...prev, [studentId]: status }));
            setMarkedFeedback(prev => {
                const copy = { ...prev };
                delete copy[studentId];
                return copy;
            });
        }, 800);
    };

    const handleHolidaySelect = async (type: string) => {
        if (!type) return;
        
        const status = type === 'End of term' ? 'END_OF_TERM' : 'HOLIDAY';
        
        if (type === 'End of term') {
            if (!confirm("Are you sure you want to mark End of Term? Attendance for this term will be completely over.")) return;
        } else {
            if (!confirm(`Are you sure you want to mark today as a ${type}? This will mark all students with 'H'.`)) return;
        }

        try {
            await fetch(`${API_BASE}/attendance/bulk-date`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ date: selectedDate, status })
            });
            // Refetch attendance for this date
            const res = await fetch(`${API_BASE}/attendance/${selectedDate}`);
            const data = await res.json();
            const mapped = data.reduce((acc: any, curr: any) => ({ ...acc, [curr.student_id]: curr.status }), {});
            setAttendance(mapped);
            
            // Also refetch the days count
            const daysRes = await fetch(`${API_BASE}/attendance/summary/days`);
            const daysData = await daysRes.json();
            setSchoolDays(daysData.count || 0);

            alert(`Successfully marked today as ${type}.`);
        } catch (e) {
            alert("Error marking holiday");
        }
    };

    // Group students by class and sort
    const groupedStudents: Record<string, any[]> = students.reduce((acc: any, student: any) => {
        // Hide if they are already in the attendance state for the day, unless editing
        if (!isEditing && attendance[student.admission_Number]) return acc;

        const className = student.class || 'Unknown Class';
        if (!acc[className]) acc[className] = [];
        acc[className].push(student);
        return acc;
    }, {});

    // Sort classes (JSS1, JSS2, JSS3 naturally sort correctly alphabetically)
    const sortedClasses = Object.keys(groupedStudents).sort();

    // Sort students within each class by S_name (Surname)
    sortedClasses.forEach(className => {
        groupedStudents[className].sort((a: any, b: any) => {
            const nameA = (a.S_name || '').toLowerCase();
            const nameB = (b.S_name || '').toLowerCase();
            return nameA.localeCompare(nameB);
        });
    });

    return (
        <div className="min-h-screen bg-gray-100 pb-10">
            {/* Header */}
            <header className="bg-white shadow-md sticky top-0 z-30">
                <div className="p-4 flex items-center justify-between">
                    <div>
                        <h1 className="text-xl font-black text-blue-900 uppercase leading-none">TLMPS Attendance</h1>
                        <p className="text-xs font-bold text-gray-500 mt-1">SCHOOL HAS OPENED FOR <span className="text-blue-600 text-sm">{schoolDays}</span> DAYS</p>
                    </div>
                    <button 
                        onClick={() => setActiveTab(activeTab === 'settings' ? 'attendance' : 'settings')}
                        className={`p-2 rounded-full transition-colors ${activeTab === 'settings' ? 'bg-blue-100 text-blue-600' : 'text-gray-400 hover:bg-gray-100 hover:text-gray-600'}`}
                    >
                        <SettingsIcon size={24} />
                    </button>
                </div>
                {/* Tabs */}
                <div className="flex border-t border-gray-100 overflow-x-auto">
                    <button 
                        onClick={() => setActiveTab('attendance')}
                        className={`flex-1 flex items-center justify-center py-3 px-4 font-bold text-sm transition-colors whitespace-nowrap ${activeTab === 'attendance' ? 'border-b-4 border-blue-600 text-blue-600 bg-blue-50' : 'text-gray-500 hover:bg-gray-50'}`}
                    >
                        <ClipboardCheck className="mr-2" size={18} /> Mark Attendance
                    </button>
                    <button 
                        onClick={() => setActiveTab('register')}
                        className={`flex-1 flex items-center justify-center py-3 px-4 font-bold text-sm transition-colors whitespace-nowrap ${activeTab === 'register' ? 'border-b-4 border-blue-600 text-blue-600 bg-blue-50' : 'text-gray-500 hover:bg-gray-50'}`}
                    >
                        <List className="mr-2" size={18} /> View Register
                    </button>
                    <button 
                        onClick={() => setActiveTab('profiles')}
                        className={`flex-1 flex items-center justify-center py-3 px-4 font-bold text-sm transition-colors whitespace-nowrap ${activeTab === 'profiles' ? 'border-b-4 border-blue-600 text-blue-600 bg-blue-50' : 'text-gray-500 hover:bg-gray-50'}`}
                    >
                        <User className="mr-2" size={18} /> Profiles
                    </button>
                </div>
            </header>

            {activeTab === 'settings' ? (
                <Settings />
            ) : activeTab === 'register' ? (
                <Register />
            ) : activeTab === 'profiles' ? (
                <Profiles />
            ) : (
                <>
                    <div className="p-4 bg-white border-b shadow-sm sticky top-[110px] z-20">
                        <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-lg border max-w-md mx-auto">
                            <CalendarIcon size={18} className="text-blue-600" />
                            <input
                                type="date"
                                value={selectedDate}
                                onChange={handleDateChange}
                                max={todayDate}
                                className="bg-transparent font-bold text-gray-700 outline-none w-full"
                            />
                        </div>
                    </div>
                    {/* Student List */}
                    <main className="p-4 max-w-md mx-auto">
                        <div className="flex gap-2 mb-6">
                            <div className="bg-gray-900 text-white p-3 rounded-lg text-center font-bold shadow-md uppercase tracking-widest text-[11px] flex-1 flex items-center justify-center">
                                Attendance for {formatDateWithSuffix(selectedDate)}
                            </div>
                            <select 
                                className="bg-red-50 text-red-600 border border-red-200 font-bold p-2 rounded-lg text-xs outline-none cursor-pointer"
                                value=""
                                onChange={(e) => handleHolidaySelect(e.target.value)}
                            >
                                <option value="" disabled>Is today a Holiday?</option>
                                <option value="Public Holiday">Public Holiday</option>
                                <option value="Mid-Term">Mid-Term</option>
                                <option value="End of term">End of term</option>
                            </select>
                        </div>
                        {isEditing && (
                            <div className="mb-4 flex justify-between items-center bg-blue-50 p-3 rounded-lg border border-blue-200">
                                <span className="font-bold text-blue-800 text-sm">Editing Mode Active</span>
                                <button 
                                    onClick={() => setIsEditing(false)} 
                                    className="text-xs font-bold bg-blue-600 text-white px-3 py-1.5 rounded hover:bg-blue-700"
                                >
                                    Done
                                </button>
                            </div>
                        )}
                        
                        {!isEditing && sortedClasses.length === 0 && students.length > 0 ? (
                            <div className="p-8 text-center bg-white rounded-xl shadow-sm border mt-2">
                                <div className="w-16 h-16 bg-green-100 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Check size={32} strokeWidth={4} />
                                </div>
                                <h2 className="text-xl font-black text-gray-800 mb-2">You have marked everyone for today!</h2>
                                <p className="text-gray-500 font-bold mb-6 text-sm">Do you want to make any changes?</p>
                                <div className="flex justify-center gap-3">
                                    <button 
                                        onClick={() => setIsEditing(true)} 
                                        className="px-4 py-2.5 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 shadow-sm transition-colors flex-1"
                                    >
                                        Yes, Edit
                                    </button>
                                    <button 
                                        onClick={() => setActiveTab('register')} 
                                        className="px-4 py-2.5 bg-gray-100 text-gray-700 font-bold rounded-lg hover:bg-gray-200 transition-colors flex-1"
                                    >
                                        No
                                    </button>
                                </div>
                            </div>
                        ) : sortedClasses.map(className => (
                            <div key={className} className="mb-6">
                                <h2 className="text-lg font-bold text-blue-900 mb-3 border-b-2 border-blue-200 pb-1">{className}</h2>
                                {groupedStudents[className].map((student: any) => {
                                    const feedback = markedFeedback[student.admission_Number];
                                    const currentStatus = attendance[student.admission_Number];
                                    
                                    if (feedback) {
                                        return (
                                            <div key={student.admission_Number} className={`mb-3 p-4 rounded-xl shadow-sm border flex items-center justify-center font-bold text-white transition-all ${feedback === 'PRESENT' ? 'bg-green-500 border-green-600' : 'bg-red-500 border-red-600'}`}>
                                                <Check className="mr-2" size={24} strokeWidth={3} /> MARKED {feedback}
                                            </div>
                                        );
                                    }

                                    return (
                                        <div key={student.admission_Number} className="bg-white mb-3 p-3 rounded-xl shadow-sm border border-gray-200 flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center overflow-hidden border">
                                                    {student.passport ? (
                                                        <img src={`/img/${student.passport}`} alt="p" className="w-full h-full object-cover" />
                                                    ) : <User className="text-blue-400" />}
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold text-blue-600">{student.admission_Number}</p>
                                                    <h3 className="font-bold text-gray-800 leading-tight">
                                                        {student.S_name} {student.L_name}
                                                    </h3>
                                                    <span className="text-[10px] bg-gray-200 px-2 py-0.5 rounded text-gray-600 font-bold uppercase">
                                                        {student.gender ? student.gender.charAt(0).toUpperCase() : ''}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Action Buttons */}
                                            <div className="flex gap-2">
                                                <button
                                                    onClick={() => markAttendance(student.admission_Number, 'ABSENT')}
                                                    className={`p-3 rounded-lg border-2 transition-all ${currentStatus === 'ABSENT' ? 'bg-red-500 border-red-600 text-white' : 'bg-white border-gray-200 text-red-500 hover:bg-red-50 active:bg-red-100'}`}
                                                >
                                                    <X size={20} strokeWidth={3} />
                                                </button>
                                                <button
                                                    onClick={() => markAttendance(student.admission_Number, 'PRESENT')}
                                                    className={`p-3 rounded-lg border-2 transition-all ${currentStatus === 'PRESENT' ? 'bg-green-500 border-green-600 text-white' : 'bg-white border-gray-200 text-green-500 hover:bg-green-50 active:bg-green-100'}`}
                                                >
                                                    <Check size={20} strokeWidth={3} />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                    </main>
                </>
            )}
        </div>
    );
}