import React, { useState, useEffect, useRef } from 'react';
import { Edit2, Trash2, Plus, Upload, X as CloseIcon } from 'lucide-react';
import * as XLSX from 'xlsx';

const API_BASE = "http://localhost:5000/api";

export default function Settings() {
    const [students, setStudents] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingStudent, setEditingStudent] = useState<any>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Form state
    const [formData, setFormData] = useState({
        admission_Number: '',
        S_name: '',
        M_name: '',
        L_name: '',
        class: '',
        department: '',
        dob: '',
        passport: '',
        gender: ''
    });

    useEffect(() => {
        fetchStudents();
    }, []);

    const fetchStudents = () => {
        setLoading(true);
        fetch(`${API_BASE}/students`)
            .then(res => res.json())
            .then(data => {
                setStudents(data);
                setLoading(false);
            });
    };

    const handleAddClick = () => {
        setEditingStudent(null);
        setFormData({ admission_Number: '', S_name: '', M_name: '', L_name: '', class: '', department: '', dob: '', passport: '', gender: '' });
        setIsModalOpen(true);
    };

    const handleEditClick = (student: any) => {
        setEditingStudent(student);
        setFormData({
            admission_Number: student.admission_Number,
            S_name: student.S_name || '',
            M_name: student.M_name || '',
            L_name: student.L_name || '',
            class: student.class || '',
            department: student.department || '',
            dob: student.dob || '',
            passport: student.passport || '',
            gender: student.gender || ''
        });
        setIsModalOpen(true);
    };

    const handleDeleteClick = async (id: string) => {
        if (!confirm("Are you sure you want to delete this student and all their attendance records?")) return;
        
        try {
            await fetch(`${API_BASE}/students/${id}`, { method: 'DELETE' });
            fetchStudents();
        } catch (e) {
            alert("Error deleting student");
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const method = editingStudent ? 'PUT' : 'POST';
            const url = editingStudent ? `${API_BASE}/students/${editingStudent.admission_Number}` : `${API_BASE}/students`;
            
            await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            setIsModalOpen(false);
            fetchStudents();
        } catch (e) {
            alert("Error saving student");
        }
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (evt) => {
            const bstr = evt.target?.result;
            const wb = XLSX.read(bstr, { type: 'binary' });
            const wsname = wb.SheetNames[0];
            const ws = wb.Sheets[wsname];
            const data = XLSX.utils.sheet_to_json(ws);
            
            try {
                const res = await fetch(`${API_BASE}/students/bulk`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(data)
                });
                const result = await res.json();
                if (result.success) {
                    alert(`Successfully imported ${result.count} students!`);
                    fetchStudents();
                } else {
                    alert("Import failed: " + result.error);
                }
            } catch (err) {
                alert("Error during bulk upload");
            }
            if (fileInputRef.current) fileInputRef.current.value = '';
        };
        reader.readAsBinaryString(file);
    };

    return (
        <div className="p-4 max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-black text-blue-900">Student Settings</h2>
                <div className="flex gap-3">
                    <button onClick={handleAddClick} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700">
                        <Plus size={18} /> Add Student
                    </button>
                    <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-green-700">
                        <Upload size={18} /> Bulk Upload
                    </button>
                    <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".xlsx, .xls" className="hidden" />
                </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 text-xs uppercase tracking-wider">
                                <th className="p-3 font-bold border-r">Admin No</th>
                                <th className="p-3 font-bold border-r">Surname</th>
                                <th className="p-3 font-bold border-r">First Name</th>
                                <th className="p-3 font-bold border-r">Class</th>
                                <th className="p-3 font-bold border-r">Gender</th>
                                <th className="p-3 font-bold text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr><td colSpan={6} className="p-10 text-center font-bold text-gray-500">Loading...</td></tr>
                            ) : students.length === 0 ? (
                                <tr><td colSpan={6} className="p-10 text-center font-bold text-gray-500">No students found</td></tr>
                            ) : (
                                students.map(student => (
                                    <tr key={student.admission_Number} className="border-b border-gray-100 hover:bg-gray-50">
                                        <td className="p-3 text-sm font-mono text-gray-600 border-r">{student.admission_Number}</td>
                                        <td className="p-3 text-sm font-bold text-gray-800 border-r">{student.S_name}</td>
                                        <td className="p-3 text-sm font-bold text-gray-800 border-r">{student.L_name} {student.M_name}</td>
                                        <td className="p-3 text-xs font-bold text-gray-600 border-r"><span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">{student.class}</span></td>
                                        <td className="p-3 text-xs font-bold text-gray-600 border-r">{student.gender}</td>
                                        <td className="p-3 flex justify-center gap-2">
                                            <button onClick={() => handleEditClick(student)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit2 size={16} /></button>
                                            <button onClick={() => handleDeleteClick(student.admission_Number)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
                        <div className="p-4 border-b flex justify-between items-center bg-gray-50 rounded-t-xl">
                            <h3 className="text-lg font-bold text-gray-800">{editingStudent ? 'Edit Student' : 'Add New Student'}</h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-500 hover:text-gray-800"><CloseIcon size={24} /></button>
                        </div>
                        <div className="p-6 overflow-y-auto">
                            <form id="studentForm" onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
                                <div className="col-span-2 sm:col-span-1">
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Admission Number</label>
                                    <input required type="number" value={formData.admission_Number} onChange={e => setFormData({...formData, admission_Number: e.target.value})} className="w-full border rounded-lg p-2 font-mono text-sm outline-none focus:border-blue-500" disabled={!!editingStudent} />
                                </div>
                                <div className="col-span-2 sm:col-span-1">
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Class</label>
                                    <input type="text" value={formData.class} onChange={e => setFormData({...formData, class: e.target.value})} className="w-full border rounded-lg p-2 text-sm outline-none focus:border-blue-500" />
                                </div>
                                <div className="col-span-2 sm:col-span-1">
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Surname</label>
                                    <input required type="text" value={formData.S_name} onChange={e => setFormData({...formData, S_name: e.target.value})} className="w-full border rounded-lg p-2 text-sm outline-none focus:border-blue-500" />
                                </div>
                                <div className="col-span-2 sm:col-span-1">
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">First Name (L_name)</label>
                                    <input type="text" value={formData.L_name} onChange={e => setFormData({...formData, L_name: e.target.value})} className="w-full border rounded-lg p-2 text-sm outline-none focus:border-blue-500" />
                                </div>
                                <div className="col-span-2 sm:col-span-1">
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Middle Name</label>
                                    <input type="text" value={formData.M_name} onChange={e => setFormData({...formData, M_name: e.target.value})} className="w-full border rounded-lg p-2 text-sm outline-none focus:border-blue-500" />
                                </div>
                                <div className="col-span-2 sm:col-span-1">
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Gender</label>
                                    <select value={formData.gender} onChange={e => setFormData({...formData, gender: e.target.value})} className="w-full border rounded-lg p-2 text-sm outline-none focus:border-blue-500">
                                        <option value="">Select Gender</option>
                                        <option value="MALE">MALE</option>
                                        <option value="FEMALE">FEMALE</option>
                                    </select>
                                </div>
                                <div className="col-span-2 sm:col-span-1">
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Department</label>
                                    <input type="text" value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})} className="w-full border rounded-lg p-2 text-sm outline-none focus:border-blue-500" />
                                </div>
                                <div className="col-span-2 sm:col-span-1">
                                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Date of Birth</label>
                                    <input type="date" value={formData.dob} onChange={e => setFormData({...formData, dob: e.target.value})} className="w-full border rounded-lg p-2 text-sm outline-none focus:border-blue-500" />
                                </div>
                            </form>
                        </div>
                        <div className="p-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl">
                            <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 font-bold text-gray-600 hover:bg-gray-200 rounded-lg">Cancel</button>
                            <button type="submit" form="studentForm" className="px-6 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700">Save Student</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
