import { useState, useEffect, useMemo } from 'react';
import { db, auth, storage } from '../../firebase';
import { signOut } from 'firebase/auth';
import {
  collection, query, where, getDocs, doc, updateDoc, onSnapshot,
  serverTimestamp, addDoc, getDoc
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import {
  Clock, Play, Eye, Users, LogOut, ChevronLeft, ChevronRight,
  Calendar, FileText, Briefcase, Plus, Search, X, Check, Bell, Award, User, MapPin, Clipboard, Phone
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import logo from '../../assets/SPH ADMIN.png';
import PackageMembers from '../reception/PackageMembers';

const DoctorDashboard = () => {
  const { user, userData } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard, queue, patients, packages, leave, attendance, payslips, notifications
  const [isCollapsed, setIsCollapsed] = useState(() => localStorage.getItem('sidebar-collapsed') === 'true');

  const normalizeDateToYYYYMMDD = (dateStr) => {
    if (!dateStr) return '';
    if (dateStr.seconds) {
      const d = new Date(dateStr.seconds * 1000);
      return d.toISOString().split('T')[0];
    }
    if (typeof dateStr !== 'string') {
      try {
        const d = new Date(dateStr);
        if (!isNaN(d.getTime())) {
          return d.toISOString().split('T')[0];
        }
      } catch (e) { }
      return '';
    }
    if (dateStr.includes('T')) return dateStr.split('T')[0];
    if (dateStr.includes('/')) {
      const parts = dateStr.split('/');
      if (parts.length === 3 && parts[2].length === 4) {
        return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
    }
    if (dateStr.includes('-')) {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        if (parts[0].length === 4) return dateStr;
        return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
    }
    try {
      const d = new Date(dateStr);
      if (!isNaN(d.getTime())) {
        return d.toISOString().split('T')[0];
      }
    } catch (e) { }
    return dateStr;
  };

  // Queue state
  const [patientsLoading, setPatientsLoading] = useState(true);
  const [allDoctorPatients, setAllDoctorPatients] = useState([]);
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(new Date());
  const [selectedBranch, setSelectedBranch] = useState('All Branches');

  const normalizeBranchName = (name) => {
    if (!name) return 'Unknown';
    const lower = name.toLowerCase();
    if (lower.includes('kphb')) return 'KPHB';
    if (lower.includes('chnr') || lower.includes('chandanagar') || lower.includes('chandnagar')) return 'Chandanagar';
    if (lower.includes('dsnr') || lower.includes('dilsukh') || lower.includes('dilshuk')) return 'Dilsukhnagar';
    if (lower.includes('nallagandla')) return 'Nallagandla';
    return name.trim();
  };

  const isMatchingDate = (dateStr, targetDate) => {
    if (!dateStr) return false;
    const tDay = targetDate.getDate();
    const tMonth = targetDate.getMonth();
    const tYear = targetDate.getFullYear();

    if (typeof dateStr === 'string' && dateStr.includes('/')) {
      const parts = dateStr.split('/');
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          const d = parseInt(parts[2], 10);
          return y === tYear && m === tMonth && d === tDay;
        } else if (parts[2].length === 4) {
          const d = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          const y = parseInt(parts[2], 10);
          return y === tYear && m === tMonth && d === tDay;
        } else {
          const d = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          const y = parseInt(parts[2], 10);
          return y === tYear && m === tMonth && d === tDay;
        }
      }
    }

    if (typeof dateStr === 'string' && dateStr.includes('-')) {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          const y = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          const d = parseInt(parts[2], 10);
          return y === tYear && m === tMonth && d === tDay;
        } else {
          const d = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          const y = parseInt(parts[2], 10);
          return y === tYear && m === tMonth && d === tDay;
        }
      }
    }

    try {
      const parsed = new Date(dateStr);
      if (!isNaN(parsed.getTime())) {
        return parsed.getDate() === tDay && parsed.getMonth() === tMonth && parsed.getFullYear() === tYear;
      }
    } catch (e) { }

    return false;
  };

  const todayPatients = useMemo(() => {
    const localDate = new Date();
    const filtered = allDoctorPatients.filter(p => {
      return isMatchingDate(p.appointmentDate, localDate);
    });

    const parseTimeStr = (timeStr) => {
      if (!timeStr || timeStr === 'N/A') return 9999;
      const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (!match) return 9999;
      let hours = parseInt(match[1], 10);
      const mins = parseInt(match[2], 10);
      const ampm = match[3].toUpperCase();
      if (ampm === 'PM' && hours < 12) hours += 12;
      if (ampm === 'AM' && hours === 12) hours = 0;
      return hours * 60 + mins;
    };

    filtered.sort((a, b) => {
      const order = { 'in-consultation': 1, 'waiting': 2, 'booked': 3, 'completed': 4, 'done': 4 };
      const statusDiff = (order[a.status] || 9) - (order[b.status] || 9);
      if (statusDiff !== 0) return statusDiff;
      
      const qA = typeof a.queueOrder === 'number' ? a.queueOrder : Infinity;
      const qB = typeof b.queueOrder === 'number' ? b.queueOrder : Infinity;
      if (qA !== qB) return qA - qB;

      const tA = parseTimeStr(a.appointmentTime || a.timeSlot);
      const tB = parseTimeStr(b.appointmentTime || b.timeSlot);
      if (tA !== tB) return tA - tB;

      const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : (a.createdAt ? new Date(a.createdAt).getTime() : 0);
      const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : (b.createdAt ? new Date(b.createdAt).getTime() : 0);
      return timeA - timeB;
    });

    return filtered;
  }, [allDoctorPatients]);

  const selectedDayPatients = useMemo(() => {
    const filtered = allDoctorPatients.filter(p => {
      return isMatchingDate(p.appointmentDate, selectedCalendarDate);
    });

    const parseTimeStr = (timeStr) => {
      if (!timeStr || timeStr === 'N/A') return 9999;
      const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
      if (!match) return 9999;
      let hours = parseInt(match[1], 10);
      const mins = parseInt(match[2], 10);
      const ampm = match[3].toUpperCase();
      if (ampm === 'PM' && hours < 12) hours += 12;
      if (ampm === 'AM' && hours === 12) hours = 0;
      return hours * 60 + mins;
    };

    filtered.sort((a, b) => {
      const order = { 'in-consultation': 1, 'waiting': 2, 'booked': 3, 'completed': 4, 'done': 4 };
      const statusDiff = (order[a.status] || 9) - (order[b.status] || 9);
      if (statusDiff !== 0) return statusDiff;
      
      const qA = typeof a.queueOrder === 'number' ? a.queueOrder : Infinity;
      const qB = typeof b.queueOrder === 'number' ? b.queueOrder : Infinity;
      if (qA !== qB) return qA - qB;

      const tA = parseTimeStr(a.appointmentTime || a.timeSlot);
      const tB = parseTimeStr(b.appointmentTime || b.timeSlot);
      if (tA !== tB) return tA - tB;

      const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : (a.createdAt ? new Date(a.createdAt).getTime() : 0);
      const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : (b.createdAt ? new Date(b.createdAt).getTime() : 0);
      return timeA - timeB;
    });

    return filtered;
  }, [allDoctorPatients, selectedCalendarDate]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [prescriptionText, setPrescriptionText] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpInterval, setFollowUpInterval] = useState('15 days');
  const [submitting, setSubmitting] = useState(false);
  const [medicalHistory, setMedicalHistory] = useState('');
  const [medicines, setMedicines] = useState([]);
  const [newMedicine, setNewMedicine] = useState({ name: '', type: 'Tablet', timing: 'Morning, Evening' });
  const [prescriptionFiles, setPrescriptionFiles] = useState([]);

  // Package Form State
  const [showPackageForm, setShowPackageForm] = useState(false);
  const [newPackageAmount, setNewPackageAmount] = useState('');
  const [newPackageStartDate, setNewPackageStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [newPackageEndDate, setNewPackageEndDate] = useState(
    new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0]
  );
  const [savingPackage, setSavingPackage] = useState(false);
  const [patientPackage, setPatientPackage] = useState(null);

  useEffect(() => {
    if (selectedPatient?.packageId) {
      const fetchPackage = async () => {
        try {
          const docRef = doc(db, 'package_members', selectedPatient.packageId);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setPatientPackage(docSnap.data());
          } else {
            setPatientPackage(null);
          }
        } catch (error) {
          console.error("Error fetching package details:", error);
        }
      };
      fetchPackage();
    } else {
      setPatientPackage(null);
    }
  }, [selectedPatient?.packageId]);

  const handleAddPackage = async () => {
    if (!newPackageAmount || isNaN(newPackageAmount)) {
      alert('Please enter a valid package amount.');
      return;
    }
    
    setSavingPackage(true);
    try {
      const total = parseFloat(newPackageAmount);
      const pId = selectedPatient.patientId || selectedPatient.id;
      
      const packageData = {
        patientId: pId,
        patientName: selectedPatient.fullName,
        patientMobile: selectedPatient.phone,
        packageName: 'Custom Package',
        totalAmount: total,
        paidAmount: 0,
        balanceAmount: total,
        startDate: newPackageStartDate,
        endDate: newPackageEndDate,
        status: 'active',
        branchId: userData?.branchId || selectedPatient.branchId || 'Unknown',
        branchName: userData?.branchName || selectedPatient.branchName || 'Unknown',
        createdAt: serverTimestamp(),
        createdBy: userData?.uid || 'doctor',
        createdByName: userData?.name || 'Doctor'
      };
      
      // Save to package_members collection
      const docRef = await addDoc(collection(db, 'package_members'), packageData);
      
      // Update selectedPatient locally to instantly show the package UI
      setSelectedPatient(prev => ({
        ...prev,
        packageId: docRef.id,
        packageName: 'Custom Package'
      }));
      setPatientPackage(packageData);
      
      // Update patient record in 'patients' collection
      if (pId) {
        await updateDoc(doc(db, 'patients', pId), {
          packageId: docRef.id,
          packageName: 'Custom Package'
        });
      }

      setShowPackageForm(false);
    } catch (error) {
      console.error("Error adding package:", error);
      alert('Failed to add package');
    } finally {
      setSavingPackage(false);
    }
  };

  // Global Patients Directory
  const [patientsList, setPatientsList] = useState([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [historyDate, setHistoryDate] = useState('');
  const [historyMonth, setHistoryMonth] = useState('');
  const [historySource, setHistorySource] = useState('All Sources');
  const [historyStatus, setHistoryStatus] = useState('All Statuses');
  const [historyBranch, setHistoryBranch] = useState('All Branches');
  
  // Patient History Modal
  const [selectedHistoryPatient, setSelectedHistoryPatient] = useState(null);
  const [historyPatientVisits, setHistoryPatientVisits] = useState([]);
  const [loadingHistoryVisits, setLoadingHistoryVisits] = useState(false);

  const handleOpenHistoryModal = async (patient) => {
    setSelectedHistoryPatient(patient);
    setLoadingHistoryVisits(true);
    try {
      const q = query(collection(db, 'patients'), where('phone', '==', patient.phone));
      const snap = await getDocs(q);
      const visits = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      visits.sort((a, b) => {
        const da = a.appointmentDate ? new Date(a.appointmentDate) : new Date(0);
        const db = b.appointmentDate ? new Date(b.appointmentDate) : new Date(0);
        return db - da;
      });
      setHistoryPatientVisits(visits);
    } catch(e) {
      console.error('Error fetching patient history:', e);
    } finally {
      setLoadingHistoryVisits(false);
    }
  };

  // Doctor Leave States
  const [leaveForm, setLeaveForm] = useState({ category: 'Casual', startDate: '', endDate: '', reason: '' });
  const [leaveList, setLeaveList] = useState([]);
  const [submittingLeave, setSubmittingLeave] = useState(false);

  // Doctor Attendance States
  const [attendanceLogs, setAttendanceLogs] = useState([]);

  // Doctor Payslip States
  const [payslips, setPayslips] = useState([]);

  // Notifications
  const [notifications, setNotifications] = useState([]);

  const toggleSidebar = () => {
    const nextVal = !isCollapsed;
    setIsCollapsed(nextVal);
    localStorage.setItem('sidebar-collapsed', String(nextVal));
  };

  const handleLogout = () => {
    signOut(auth);
  };

  const normalizeDoctorName = (name) => {
    if (!name) return '';
    return name
      .toLowerCase()
      .replace(/^dr\.\s*/i, '')
      .replace(/^dr\s*/i, '')
      .replace(/\./g, '')
      .replace(/\s+/g, '')
      .trim();
  };

  useEffect(() => {
    if (!userData) return;
    setPatientsLoading(true);

    let latestWalkins = [];
    let latestOnline = [];

    const combineAndSet = () => {
      setAllDoctorPatients([...latestWalkins, ...latestOnline]);
      setPatientsLoading(false);
    };

    // 1. Live Consultation Queue listener (including booked paid appointments)
    const q = query(
      collection(db, 'patients'),
      where('status', 'in', ['booked', 'waiting', 'in-consultation', 'completed', 'done'])
    );

    const unsubscribeQueue = onSnapshot(q, (snapshot) => {
      const list = [];
      const docNorm = normalizeDoctorName(userData.name || '');
      snapshot.forEach(doc => {
        const p = doc.data();
        const patDocNorm = normalizeDoctorName(p.doctor || '');
        const isMine = patDocNorm && docNorm && (
          patDocNorm.includes(docNorm) || docNorm.includes(patDocNorm)
        );
        if (isMine) {
          // Bypassing booked but unpaid appointments
          if (p.status === 'booked' && p.paymentStatus !== 'paid') {
            return;
          }
          list.push({ id: doc.id, _type: 'walkin', ...p });
        }
      });

      latestWalkins = list;
      combineAndSet();
    });

    // 1.5. Online Appointments listener
    const qAppts = query(
      collection(db, 'appointments'),
      where('status', 'in', ['pending', 'booked'])
    );

    const unsubscribeAppts = onSnapshot(qAppts, (snapshot) => {
      const list = [];
      const docNorm = normalizeDoctorName(userData.name || '');
      snapshot.forEach(doc => {
        const appt = doc.data();
        if (appt.checkedInAt) return; // if it was checked in, it should be in patients collection
        const patDocNorm = normalizeDoctorName(appt.doctorName || appt.doctor || '');
        const isMine = patDocNorm && docNorm && (
          patDocNorm.includes(docNorm) || docNorm.includes(patDocNorm)
        );
        if (isMine) {
          if (appt.status === 'booked' && appt.paymentStatus !== 'paid') {
            return;
          }
          let formattedDate = appt.dateString || appt.date || 'No Date';
          if (formattedDate.includes('-')) {
            const parts = formattedDate.split('-');
            if (parts.length === 3) {
              formattedDate = `${parts[2]}/${parts[1]}/${parts[0]}`;
            }
          }
          list.push({
            ...appt,
            id: doc.id,
            _type: 'online',
            fullName: appt.patientName || 'Online Patient',
            regId: 'ONLINE',
            phone: appt.phone || 'N/A',
            email: appt.email || '',
            appointmentDate: formattedDate,
            appointmentTime: appt.timeSlot || 'N/A',
            doctor: appt.doctorName ? (appt.doctorName.startsWith('Dr.') ? appt.doctorName : `Dr. ${appt.doctorName}`) : 'General Doctor',
            status: appt.status === 'pending' ? 'waiting' : (appt.status || 'waiting'),
            createdAt: appt.createdAt
          });
        }
      });
      latestOnline = list;
      combineAndSet();
    });

    // 2. Patient Directory real-time listener
    const qAllPat = query(collection(db, 'patients'));
    const unsubscribeAllPat = onSnapshot(qAllPat, (snap) => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      setPatientsList(list);
    });

    // 3. My Leaves listener
    const qLeaves = query(collection(db, 'leave_requests'), where('userId', '==', user.uid));
    const unsubscribeLeaves = onSnapshot(qLeaves, (snap) => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      setLeaveList(list);
    });

    // 4. My Attendance Logs
    const qLogs = query(collection(db, 'activity_logs'), where('userId', '==', user.uid));
    const unsubscribeLogs = onSnapshot(qLogs, (snap) => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
      setAttendanceLogs(list);
    });

    // 5. My Payslips
    const qPay = query(collection(db, 'salaries'), where('staffId', '==', user.uid));
    const unsubscribePay = onSnapshot(qPay, (snap) => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      setPayslips(list);
    });

    // 6. Notifications
    const qNotif = query(collection(db, 'notifications'), where('userId', '==', user.uid));
    const unsubscribeNotif = onSnapshot(qNotif, (snap) => {
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setNotifications(list);
    });

    return () => {
      unsubscribeQueue();
      unsubscribeAppts();
      unsubscribeAllPat();
      unsubscribeLeaves();
      unsubscribeLogs();
      unsubscribePay();
      unsubscribeNotif();
    };
  }, [userData]);

  const handleStartConsultation = async (patient) => {
    try {
      await updateDoc(doc(db, 'patients', patient.id), {
        status: 'in-consultation'
      });
      handleOpenPrescribeModal(patient);
    } catch (e) {
      alert('Failed to start consultation');
    }
  };

  const handleOpenPrescribeModal = (patient) => {
    setSelectedPatient(patient);
    setPrescriptionText(patient.prescriptionNotes || '');
    setMedicalHistory(patient.medicalHistory || '');
    setMedicines([]); 
    setFollowUpDate(patient.followUpDate || '');
    setFollowUpInterval(patient.followUpInterval || '15 days');
  };

  const handleSavePrescription = async (e) => {
    e.preventDefault();
    if (!prescriptionText.trim() && prescriptionFiles.length === 0) {
      alert('Please write prescription notes or upload a prescription file.');
      return;
    }
    setSubmitting(true);
    try {
      const uploadedUrls = [];
      if (prescriptionFiles.length > 0) {
        for (const file of prescriptionFiles) {
          const fileRef = ref(storage, `prescriptions/${selectedPatient.id}_${Date.now()}_${file.name}`);
          await uploadBytes(fileRef, file);
          const url = await getDownloadURL(fileRef);
          uploadedUrls.push(url);
        }
      }

      const updateData = {
        status: 'completed',
        subject: selectedPatient.complaint || selectedPatient.subject || 'Consultation',
        followUpDate: followUpDate || '',
        followUpInterval: followUpInterval,
        prescriptionNotes: prescriptionText,
        diagnosisNotes: prescriptionText,
        diagnosisMode: 'text',
        medicines: medicines.length > 0 ? medicines : [],
        medicalHistory: medicalHistory,
        prescribedAt: serverTimestamp()
      };

      if (uploadedUrls.length > 0) {
        const currentUrls = selectedPatient.prescriptionUrls || (selectedPatient.prescriptionUrl ? [selectedPatient.prescriptionUrl] : []);
        updateData.prescriptionUrls = [...currentUrls, ...uploadedUrls];
        updateData.prescriptionUrl = uploadedUrls[0];
      }

      await updateDoc(doc(db, 'patients', selectedPatient.id), updateData);

      await addDoc(collection(db, 'patient_list'), {
        patientId: selectedPatient.id,
        fullName: selectedPatient.fullName || 'Patient',
        phone: selectedPatient.phone || '',
        email: selectedPatient.email || '',
        regId: selectedPatient.registrationId || '',
        doctor: userData?.name || 'Doctor',
        branchId: selectedPatient.branchId || userData?.branchId || 'KPHB',
        branchName: selectedPatient.branchName || userData?.branchName || 'KPHB Branch',
        status: 'completed',
        followUpDate: followUpDate || '',
        followUpInterval: followUpInterval,
        prescriptionNotes: prescriptionText,
        medicalHistory: medicalHistory,
        createdAt: serverTimestamp()
      });

      await addDoc(collection(db, 'medicine_requests'), {
        patientId: selectedPatient.id,
        patientName: selectedPatient.fullName,
        phone: selectedPatient.phone || '',
        doctorName: userData?.name || 'Doctor',
        branchId: selectedPatient.branchId || userData?.branchId || 'KPHB',
        branchName: selectedPatient.branchName || userData?.branchName || 'KPHB Branch',
        subject: selectedPatient.complaint || selectedPatient.subject || 'Consultation',
        status: 'pending',
        requestedAt: serverTimestamp(),
        medicines: medicines.length > 0 ? medicines : []
      });

      alert('Prescription submitted successfully! Sent to receptionist counter.');
      setSelectedPatient(null);
    } catch (e) {
      alert('Failed to submit prescription: ' + e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    if (!leaveForm.reason.trim()) {
      alert('Please fill out the reason for leave.');
      return;
    }
    setSubmittingLeave(true);
    try {
      await addDoc(collection(db, 'leave_requests'), {
        userId: user.uid,
        staffName: userData?.name || 'Doctor',
        staffRole: 'doctor',
        branchId: userData?.branchId || 'KPHB',
        branchName: userData?.branchName || 'KPHB Branch',
        category: leaveForm.category,
        leaveType: leaveForm.category,
        startDate: leaveForm.startDate,
        endDate: leaveForm.endDate,
        reason: leaveForm.reason,
        status: 'pending',
        createdAt: new Date().toISOString()
      });
      alert('Leave request submitted successfully.');
      setLeaveForm({ category: 'Casual', startDate: '', endDate: '', reason: '' });
    } catch (err) {
      alert('Error submitting leave: ' + err.message);
    } finally {
      setSubmittingLeave(false);
    }
  };

  const filteredPatientsList = patientsList.filter(p => {
    // 1. Doctor check (always enforced)
    const docNorm = normalizeDoctorName(userData?.name || '');
    const patDocNorm = normalizeDoctorName(p.doctor || p.doctorName || '');
    const isMine = patDocNorm && docNorm && (patDocNorm.includes(docNorm) || docNorm.includes(patDocNorm));
    if (!isMine) return false;

    // 2. Date/Month check
    if (historyDate) {
      const d1 = new Date(historyDate);
      if (isNaN(d1.getTime())) return false;
      const d1Str = `${d1.getFullYear()}-${String(d1.getMonth()+1).padStart(2,'0')}-${String(d1.getDate()).padStart(2,'0')}`;
      
      const pDate = p.appointmentDate || p.dateString || p.date;
      if (!pDate) return false;
      let pDateStr = '';
      if (pDate.includes('-')) {
        const parts = pDate.split('-');
        pDateStr = parts[0].length === 4 ? pDate : `${parts[2]}-${parts[1]}-${parts[0]}`;
      } else if (pDate.includes('/')) {
        const parts = pDate.split('/');
        pDateStr = `${parts[2]}-${parts[1]}-${parts[0]}`;
      }
      if (pDateStr !== d1Str) return false;
    } else if (historyMonth) {
      const pDate = p.appointmentDate || p.dateString || p.date;
      if (!pDate) return false;
      let dObj = null;
      if (typeof pDate === 'string' && pDate.includes('-')) {
        const parts = pDate.split('-');
        if (parts.length === 3) dObj = new Date(parts[0].length === 4 ? pDate : `${parts[2]}-${parts[1]}-${parts[0]}`);
      } else if (typeof pDate === 'string' && pDate.includes('/')) {
        const parts = pDate.split('/');
        if (parts.length === 3) dObj = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
      }
      if (dObj && !isNaN(dObj.getTime())) {
        const m = `${dObj.getFullYear()}-${String(dObj.getMonth() + 1).padStart(2, '0')}`;
        if (m !== historyMonth) return false;
      } else {
        return false;
      }
    } else {
      // Default: Today and yesterday
      const localToday = new Date();
      const localYesterday = new Date();
      localYesterday.setDate(localYesterday.getDate() - 1);
      
      const isToday = isMatchingDate(p.appointmentDate || p.dateString || p.date, localToday);
      const isYesterday = isMatchingDate(p.appointmentDate || p.dateString || p.date, localYesterday);
      
      if (!isToday && !isYesterday) return false;
    }

    // 3. Search check
    const q = patientSearch.toLowerCase().trim();
    if (q && !(p.fullName?.toLowerCase().includes(q) || p.phone?.includes(q))) return false;

    // 4. Source check
    if (historySource !== 'All Sources' && (p.source || 'Walk-in') !== historySource) return false;

    // 5. Status check
    if (historyStatus !== 'All Statuses' && p.status !== historyStatus) return false;

    // 6. Branch check
    if (historyBranch !== 'All Branches' && p.branchName !== historyBranch) return false;

    return true;
  });

  const activeQueue = todayPatients.filter(p => p.status === 'booked' || p.status === 'waiting' || p.status === 'in-consultation');
  const completedQueue = todayPatients.filter(p => p.status === 'completed' || p.status === 'done');

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: isCollapsed ? 'center' : 'space-between',
          gap: '8px',
          padding: '16px',
          borderBottom: '1px solid rgba(0, 0, 0, 0.1)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
            <img src={logo} alt="Logo" style={{ height: isCollapsed ? '35px' : '40px', transition: 'all 0.3s ease' }} />
            {!isCollapsed && (
              <span style={{
                color: 'var(--primary-color)',
                fontWeight: '700',
                fontSize: '0.85rem',
                whiteSpace: 'nowrap'
              }}>
                SPH Doctor Portal
              </span>
            )}
          </div>
          <button onClick={toggleSidebar} style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: '4px', color: 'var(--primary-color)' }}>
            {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        <div style={{ padding: '8px 16px', borderBottom: '1px solid rgba(0, 0, 0, 0.05)' }}>
          {!isCollapsed && (
            <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
              {userData?.name || 'Physician'}
            </p>
          )}
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, marginTop: '20px' }}>
          <button onClick={() => setActiveTab('dashboard')} className={`sidebar-btn ${activeTab === 'dashboard' ? 'active' : ''}`}>
            <Calendar size={16} />
            <span className="sidebar-text">Dashboard</span>
          </button>

          <button onClick={() => setActiveTab('queue')} className={`sidebar-btn ${activeTab === 'queue' ? 'active' : ''}`}>
            <Clock size={16} />
            <span className="sidebar-text">Consultation Queue</span>
          </button>

          <button onClick={() => setActiveTab('patients')} className={`sidebar-btn ${activeTab === 'patients' ? 'active' : ''}`}>
            <Users size={16} />
            <span className="sidebar-text">History</span>
          </button>

          <button onClick={() => setActiveTab('packages')} className={`sidebar-btn ${activeTab === 'packages' ? 'active' : ''}`}>
            <Award size={16} />
            <span className="sidebar-text">Packages</span>
          </button>

          {/* Hidden Tabs
          <button onClick={() => setActiveTab('leave')} className={`sidebar-btn ${activeTab === 'leave' ? 'active' : ''}`}>
            <Calendar size={16} />
            <span className="sidebar-text">Apply Leave</span>
          </button>

          <button onClick={() => setActiveTab('attendance')} className={`sidebar-btn ${activeTab === 'attendance' ? 'active' : ''}`}>
            <Clock size={16} />
            <span className="sidebar-text">My Attendance</span>
          </button>

          <button onClick={() => setActiveTab('payslips')} className={`sidebar-btn ${activeTab === 'payslips' ? 'active' : ''}`}>
            <Briefcase size={16} />
            <span className="sidebar-text">My Payslips</span>
          </button>

          <button onClick={() => setActiveTab('notifications')} className={`sidebar-btn ${activeTab === 'notifications' ? 'active' : ''}`}>
            <Bell size={16} />
            <span className="sidebar-text">Notifications ({notifications.length})</span>
          </button>
          */}
        </nav>

        <button onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 16px', color: '#fca5a5', border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left', fontSize: '13px', marginTop: 'auto' }}>
          <LogOut size={16} />
          <span className="sidebar-text">Sign Out</span>
        </button>
      </aside>

      {/* Main Content Area */}
      <main className="main-content" style={{ display: selectedPatient ? 'none' : 'block' }}>
        {/* TAB 0: DASHBOARD */}
        {activeTab === 'dashboard' && (() => {
          // Date helpers
          const localToday = new Date();
          const localTodayStrYYYYMMDD = localToday.toISOString().split('T')[0];

          // Calendar calculations
          const handlePrevMonth = () => {
            setCalendarDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
          };

          const handleNextMonth = () => {
            setCalendarDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
          };

          const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
          const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

          const renderCalendar = () => {
            const year = calendarDate.getFullYear();
            const month = calendarDate.getMonth();
            const daysInMonth = getDaysInMonth(year, month);
            const firstDay = getFirstDayOfMonth(year, month);
            const days = [];

            // Padding days from previous month
            for (let i = 0; i < firstDay; i++) {
              days.push(<div key={`pad-${i}`} style={{ width: '40px', height: '40px' }} />);
            }

            // Current month days
            for (let dNum = 1; dNum <= daysInMonth; dNum++) {
              const dateVal = new Date(year, month, dNum);
              const isToday = dateVal.toDateString() === new Date().toDateString();
              const isSelected = dateVal.toDateString() === selectedCalendarDate.toDateString();

              // Has appointments
              const dYYYY = dateVal.getFullYear();
              const dMM = String(dateVal.getMonth() + 1).padStart(2, '0');
              const dDD = String(dateVal.getDate()).padStart(2, '0');
              const dateStrYYYYMMDD = `${dYYYY}-${dMM}-${dDD}`;
              const dateStrDDMMYYYY = `${dDD}/${dMM}/${dYYYY}`;

              const hasAppts = allDoctorPatients.some(p => {
                const apptDate = String(p.appointmentDate || '').trim();
                return apptDate === dateStrYYYYMMDD || apptDate === dateStrDDMMYYYY;
              });

              days.push(
                <button
                  key={`day-${dNum}`}
                  onClick={() => setSelectedCalendarDate(dateVal)}
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    border: 'none',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    position: 'relative',
                    background: isSelected ? 'var(--primary-color)' : isToday ? 'rgba(168, 206, 58, 0.15)' : 'transparent',
                    color: isSelected ? '#fff' : isToday ? 'var(--primary-color)' : 'var(--text-main)',
                    fontWeight: isSelected || isToday ? 'bold' : 'normal',
                    fontSize: '14px',
                    transition: 'all 0.2s ease',
                    outline: 'none'
                  }}
                  className={isSelected ? '' : 'calendar-day-btn'}
                >
                  {dNum}
                  {hasAppts && (
                    <span
                      style={{
                        width: '5px',
                        height: '5px',
                        borderRadius: '50%',
                        background: isSelected ? '#fff' : 'var(--secondary)',
                        position: 'absolute',
                        bottom: '4px'
                      }}
                    />
                  )}
                </button>
              );
            }

            return days;
          };

          // Filter queue-wise for the selected day and branch
          const branchFilteredPatients = selectedBranch === 'All Branches' ? selectedDayPatients : selectedDayPatients.filter(p => normalizeBranchName(p.branchName || p.branchId) === selectedBranch);
          const bookedAppts = branchFilteredPatients.filter(p => p.status === 'booked');
          const waitingAppts = branchFilteredPatients.filter(p => p.status === 'waiting');
          const activeAppts = branchFilteredPatients.filter(p => p.status === 'in-consultation');
          const completedAppts = branchFilteredPatients.filter(p => p.status === 'completed' || p.status === 'done');

          // Compute unified active queue sorted strictly by queueOrder -> slot time -> createdAt
          const activeList = branchFilteredPatients.filter(p => p.status === 'booked' || p.status === 'waiting' || p.status === 'in-consultation');
          
          const parseTimeStr = (timeStr) => {
            if (!timeStr || typeof timeStr !== 'string') return 0;
            const match = timeStr.match(/(\d+):(\d+)\s*(AM|PM)/i);
            if (!match) return 0;
            let hours = parseInt(match[1], 10);
            const minutes = parseInt(match[2], 10);
            const ampm = match[3].toUpperCase();
            if (ampm === 'PM' && hours < 12) hours += 12;
            if (ampm === 'AM' && hours === 12) hours = 0;
            return hours * 60 + minutes;
          };

          const sortedActive = [...activeList].sort((a, b) => {
            const qA = typeof a.queueOrder === 'number' ? a.queueOrder : Infinity;
            const qB = typeof b.queueOrder === 'number' ? b.queueOrder : Infinity;
            if (qA !== qB) return qA - qB;

            const tA = parseTimeStr(a.appointmentTime || a.timeSlot);
            const tB = parseTimeStr(b.appointmentTime || b.timeSlot);
            if (tA !== tB) return tA - tB;

            const timeA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : (a.createdAt ? new Date(a.createdAt).getTime() : 0);
            const timeB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : (b.createdAt ? new Date(b.createdAt).getTime() : 0);
            return timeA - timeB;
          });

          return (
            <div className="fade-in">
              {/* Welcome Card */}
              <div style={{ marginBottom: '24px' }}>
                <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: '700', color: 'var(--text-main)' }}>
                  Welcome back, {userData?.name ? userData.name.replace(/^Dr\.\s*/i, 'Dr. ') : 'Dr. Physician'}!
                </h1>
                <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  View your complete consultation schedule across all branches.
                </p>
              </div>

              {/* Full Width Layout */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px', alignItems: 'start' }}>
                
                {/* Queue Container */}
                <div>
                  {/* Summary Metric Boxes */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                    
                    {/* Total Appointments Card */}
                    <div style={{ padding: '24px', borderRadius: '16px', background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)', boxShadow: '0 10px 20px rgba(2, 132, 199, 0.2)', position: 'relative', overflow: 'hidden', color: '#fff' }}>
                      <div style={{ position: 'absolute', right: '-15px', top: '-15px', opacity: 0.15 }}>
                        <Users size={100} color="#fff" />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                        <Users size={18} color="#e0f2fe" />
                        <span style={{ fontSize: '13px', fontWeight: '700', color: '#e0f2fe', textTransform: 'uppercase', letterSpacing: '1px' }}>Total Appointments</span>
                      </div>
                      <div style={{ fontSize: '36px', fontWeight: '800', margin: 0, textShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>{branchFilteredPatients.length}</div>
                    </div>

                    {/* Ongoing / Waiting Card */}
                    <div style={{ padding: '24px', borderRadius: '16px', background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)', boxShadow: '0 10px 20px rgba(14, 165, 233, 0.2)', position: 'relative', overflow: 'hidden', color: '#fff' }}>
                      <div style={{ position: 'absolute', right: '-15px', top: '-15px', opacity: 0.15 }}>
                        <Clock size={100} color="#fff" />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                        <Clock size={18} color="#e0f2fe" />
                        <span style={{ fontSize: '13px', fontWeight: '700', color: '#e0f2fe', textTransform: 'uppercase', letterSpacing: '1px' }}>Ongoing / Waiting</span>
                      </div>
                      <div style={{ fontSize: '36px', fontWeight: '800', margin: 0, textShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>{activeAppts.length + waitingAppts.length}</div>
                    </div>

                    {/* Completed Card */}
                    <div style={{ padding: '24px', borderRadius: '16px', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', boxShadow: '0 10px 20px rgba(16, 185, 129, 0.2)', position: 'relative', overflow: 'hidden', color: '#fff' }}>
                      <div style={{ position: 'absolute', right: '-15px', top: '-15px', opacity: 0.15 }}>
                        <Check size={100} color="#fff" />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                        <Check size={18} color="#d1fae5" />
                        <span style={{ fontSize: '13px', fontWeight: '700', color: '#d1fae5', textTransform: 'uppercase', letterSpacing: '1px' }}>Completed</span>
                      </div>
                      <div style={{ fontSize: '36px', fontWeight: '800', margin: 0, textShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>{completedAppts.length}</div>
                    </div>

                  </div>

                  <div style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                    <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Clock size={18} color="var(--primary-color)" />
                      Consultation Queue
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      {/* Calendar Picker */}
                      <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '4px 8px' }}>
                        <Calendar size={16} color="var(--primary-color)" style={{ marginRight: '8px' }} />
                        <input 
                          type="date" 
                          value={
                            selectedCalendarDate.getFullYear() + '-' + 
                            String(selectedCalendarDate.getMonth() + 1).padStart(2, '0') + '-' + 
                            String(selectedCalendarDate.getDate()).padStart(2, '0')
                          }
                          onChange={(e) => {
                            if(e.target.value) {
                              const [y, m, d] = e.target.value.split('-');
                              setSelectedCalendarDate(new Date(y, m - 1, d));
                            }
                          }}
                          style={{ background: 'transparent', border: 'none', color: 'var(--text-main)', outline: 'none', cursor: 'pointer', fontSize: '13px' }}
                        />
                      </div>
                      
                      {/* Branch Filter */}
                      <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '4px 8px' }}>
                        <MapPin size={16} color="var(--primary-color)" style={{ marginRight: '8px' }} />
                        <select 
                          value={selectedBranch} 
                          onChange={(e) => setSelectedBranch(e.target.value)}
                          style={{ background: 'transparent', border: 'none', color: 'var(--text-main)', outline: 'none', cursor: 'pointer', fontSize: '13px', width: '130px' }}
                        >
                          <option value="All Branches" style={{ color: '#000' }}>All Branches</option>
                          {Array.from(new Set(allDoctorPatients.map(p => normalizeBranchName(p.branchName || p.branchId)).filter(Boolean))).map(branch => (
                            <option key={branch} value={branch} style={{ color: '#000' }}>{branch}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {selectedDayPatients.length === 0 ? (
                    <div className="glass-panel" style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      No appointments scheduled for this date.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                      
                      {/* 1. Booked & Paid */}
                      {bookedAppts.length > 0 && (
                        <div style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', borderTop: '4px solid #0369a1' }}>
                          <h4 style={{ margin: '0 0 16px 0', color: '#0f172a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '1.1rem' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div style={{ backgroundColor: '#e0f2fe', padding: '6px', borderRadius: '8px' }}><Calendar size={18} color="#0369a1" /></div>
                              Booked & Paid
                            </span>
                            <span style={{ backgroundColor: '#f1f5f9', color: '#475569', padding: '4px 12px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 'bold' }}>{bookedAppts.length} Patients</span>
                          </h4>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {bookedAppts.map(p => (
                              <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc', transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'default' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 12px -3px rgba(0, 0, 0, 0.05)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}>
                                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(180px, 1.5fr) minmax(120px, 1fr) minmax(120px, 1fr) minmax(180px, 2fr) minmax(120px, 1fr)', gap: '16px', flex: 1, alignItems: 'center' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <span style={{ fontSize: '0.75rem', fontWeight: '800', background: '#bae6fd', color: '#0369a1', padding: '4px 8px', borderRadius: '6px' }}>
                                      Q{sortedActive.findIndex(item => item.id === p.id) + 1}
                                    </span>
                                    <div>
                                      <div style={{ fontWeight: '700', color: '#0f172a', fontSize: '1.05rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.fullName}</div>
                                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{p.appointmentTime || 'N/A'}</div>
                                    </div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Reg ID</div>
                                    <div style={{ fontSize: '0.9rem', color: '#334155', fontWeight: '600' }}>{p.regId || p.registrationId || 'N/A'}</div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Branch</div>
                                    <div style={{ fontSize: '0.9rem', color: '#334155', fontWeight: '500', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.branchName || 'N/A'}</div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Subject / Complaint</div>
                                    <div style={{ fontSize: '0.9rem', color: '#0369a1', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.complaint || p.subject || p.symptoms || 'None'}</div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Mobile</div>
                                    <div style={{ fontSize: '0.9rem', color: '#334155', fontWeight: '500' }}>{p.phone || 'N/A'}</div>
                                  </div>
                                </div>
                                <button onClick={() => handleStartConsultation(p.id)} style={{ padding: '10px 20px', backgroundColor: '#0369a1', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', transition: 'background-color 0.2s', whiteSpace: 'nowrap', marginLeft: '16px' }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#075985'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#0369a1'}>
                                  Start Consultation
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 2. Waiting Room */}
                      {waitingAppts.length > 0 && (
                        <div style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', borderTop: '4px solid #0ea5e9' }}>
                          <h4 style={{ margin: '0 0 16px 0', color: '#0f172a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '1.1rem' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div style={{ backgroundColor: '#e0f2fe', padding: '6px', borderRadius: '8px' }}><Clock size={18} color="#0ea5e9" /></div>
                              Waiting Room
                            </span>
                            <span style={{ backgroundColor: '#f1f5f9', color: '#475569', padding: '4px 12px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 'bold' }}>{waitingAppts.length} Patients</span>
                          </h4>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {waitingAppts.map(p => (
                              <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc', transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'default' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 12px -3px rgba(0, 0, 0, 0.05)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}>
                                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(180px, 1.5fr) minmax(120px, 1fr) minmax(120px, 1fr) minmax(180px, 2fr) minmax(120px, 1fr)', gap: '16px', flex: 1, alignItems: 'center' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <span style={{ fontSize: '0.75rem', fontWeight: '800', background: '#bae6fd', color: '#0284c7', padding: '4px 8px', borderRadius: '6px' }}>
                                      Q{sortedActive.findIndex(item => item.id === p.id) + 1}
                                    </span>
                                    <div>
                                      <div style={{ fontWeight: '700', color: '#0f172a', fontSize: '1.05rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.fullName}</div>
                                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{p.appointmentTime || 'N/A'}</div>
                                    </div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Reg ID</div>
                                    <div style={{ fontSize: '0.9rem', color: '#334155', fontWeight: '600' }}>{p.regId || p.registrationId || 'N/A'}</div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Branch</div>
                                    <div style={{ fontSize: '0.9rem', color: '#334155', fontWeight: '500', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.branchName || 'N/A'}</div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Subject / Complaint</div>
                                    <div style={{ fontSize: '0.9rem', color: '#0ea5e9', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.complaint || p.subject || p.symptoms || 'None'}</div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Mobile</div>
                                    <div style={{ fontSize: '0.9rem', color: '#334155', fontWeight: '500' }}>{p.phone || 'N/A'}</div>
                                  </div>
                                </div>
                                <button onClick={() => handleStartConsultation(p)} style={{ padding: '10px 20px', backgroundColor: '#0ea5e9', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', transition: 'background-color 0.2s', whiteSpace: 'nowrap', marginLeft: '16px' }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#0284c7'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#0ea5e9'}>
                                  Start Consultation
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 3. In Consultation */}
                      {activeAppts.length > 0 && (
                        <div style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', borderTop: '4px solid #10b981' }}>
                          <h4 style={{ margin: '0 0 16px 0', color: '#0f172a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '1.1rem' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div style={{ backgroundColor: '#d1fae5', padding: '6px', borderRadius: '8px' }}><Users size={18} color="#10b981" /></div>
                              In Consultation
                            </span>
                            <span style={{ backgroundColor: '#f1f5f9', color: '#475569', padding: '4px 12px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 'bold' }}>{activeAppts.length} Patients</span>
                          </h4>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {activeAppts.map(p => (
                              <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderRadius: '12px', border: '2px solid #a7f3d0', backgroundColor: '#ecfdf5', transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'default' }} onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 12px -3px rgba(0, 0, 0, 0.05)'; }} onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}>
                                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(180px, 1.5fr) minmax(120px, 1fr) minmax(120px, 1fr) minmax(180px, 2fr) minmax(120px, 1fr)', gap: '16px', flex: 1, alignItems: 'center' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <span style={{ fontSize: '0.75rem', fontWeight: '800', background: '#a7f3d0', color: '#059669', padding: '4px 8px', borderRadius: '6px' }}>
                                      Q{sortedActive.findIndex(item => item.id === p.id) + 1}
                                    </span>
                                    <div>
                                      <div style={{ fontWeight: '700', color: '#0f172a', fontSize: '1.05rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.fullName}</div>
                                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{p.appointmentTime || 'N/A'}</div>
                                    </div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Reg ID</div>
                                    <div style={{ fontSize: '0.9rem', color: '#0f172a', fontWeight: '600' }}>{p.regId || p.registrationId || 'N/A'}</div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Branch</div>
                                    <div style={{ fontSize: '0.9rem', color: '#0f172a', fontWeight: '500', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.branchName || 'N/A'}</div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Subject / Complaint</div>
                                    <div style={{ fontSize: '0.9rem', color: '#059669', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.complaint || p.subject || p.symptoms || 'None'}</div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#059669', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Mobile</div>
                                    <div style={{ fontSize: '0.9rem', color: '#0f172a', fontWeight: '500' }}>{p.phone || 'N/A'}</div>
                                  </div>
                                </div>
                                <button onClick={() => handleOpenPrescribeModal(p)} style={{ padding: '10px 20px', backgroundColor: '#fff', color: '#059669', border: '2px solid #34d399', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', transition: 'background-color 0.2s', whiteSpace: 'nowrap', marginLeft: '16px' }} onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#d1fae5'} onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#fff'}>
                                  Finish & Prescribe
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 4. Completed */}
                      {completedAppts.length > 0 && (
                        <div style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', borderTop: '4px solid #059669' }}>
                          <h4 style={{ margin: '0 0 16px 0', color: '#0f172a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '1.1rem' }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div style={{ backgroundColor: '#d1fae5', padding: '6px', borderRadius: '8px' }}><Check size={18} color="#059669" /></div>
                              Completed Consultations
                            </span>
                            <span style={{ backgroundColor: '#f1f5f9', color: '#475569', padding: '4px 12px', borderRadius: '20px', fontSize: '0.85rem', fontWeight: 'bold' }}>{completedAppts.length} Patients</span>
                          </h4>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {completedAppts.map(p => (
                              <div key={p.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderRadius: '12px', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(180px, 1.5fr) minmax(120px, 1fr) minmax(120px, 1fr) minmax(180px, 2fr) minmax(120px, 1fr)', gap: '16px', flex: 1, alignItems: 'center', opacity: 0.7 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    <div>
                                      <div style={{ fontWeight: '700', color: '#64748b', fontSize: '1.05rem', textDecoration: 'line-through', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.fullName}</div>
                                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{p.appointmentTime || 'N/A'}</div>
                                    </div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Reg ID</div>
                                    <div style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: '600' }}>{p.regId || p.registrationId || 'N/A'}</div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Branch</div>
                                    <div style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: '500', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.branchName || 'N/A'}</div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Subject / Complaint</div>
                                    <div style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.complaint || p.subject || p.symptoms || 'None'}</div>
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '2px' }}>Mobile</div>
                                    <div style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: '500' }}>{p.phone || 'N/A'}</div>
                                  </div>
                                </div>
                                <span style={{ fontSize: '0.75rem', fontWeight: '800', background: '#d1fae5', color: '#059669', padding: '6px 12px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '4px', marginLeft: '16px', whiteSpace: 'nowrap' }}>
                                  <Check size={14} /> Done
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    </div>
                  )}
                </div>

              </div>
            </div>
          );
        })()}

        {/* TAB 1: CONSULTATION QUEUE */}
        {activeTab === 'queue' && (
          <div className="fade-in">
            <h2 style={{ marginBottom: '24px' }}>Live Queue Overview</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '30px' }}>
              <div>
                <h3 style={{ marginBottom: '16px' }}>Checked-in Patients ({activeQueue.length})</h3>
                {patientsLoading ? (
                  <div className="glass-panel" style={{ padding: '24px', textAlign: 'center' }}>Loading queue...</div>
                ) : activeQueue.length === 0 ? (
                  <div className="glass-panel" style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No patients checked in for consultation today.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {activeQueue.map((p, index) => (
                      <div key={p.id} className="glass-panel" style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <h4 style={{ margin: '0 0 4px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '12px', fontWeight: '800', background: 'rgba(37, 142, 200, 0.1)', color: 'var(--secondary)', padding: '2px 8px', borderRadius: '4px' }}>
                              Q{index + 1}
                            </span>
                            {p.fullName}
                          </h4>
                          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '13px' }}>
                            Phone: {p.phone} | Age: {p.age || 'N/A'} | Complaint: {p.complaint || p.subject || p.symptoms || 'N/A'}
                          </p>
                        </div>
                        <div>
                          {p.status === 'waiting' || p.status === 'booked' ? (
                            <button className="btn-primary" onClick={() => handleStartConsultation(p.id)}>
                              Start Consult
                            </button>
                          ) : (
                            <button className="btn-secondary" style={{ border: '1px solid var(--primary-color)' }} onClick={() => handleOpenPrescribeModal(p)}>
                              Prescribe Notes
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 style={{ marginBottom: '16px' }}>Consultations Completed Today ({completedQueue.length})</h3>
                <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {completedQueue.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', textAlign: 'center', margin: 0 }}>No consultations completed yet today.</p>
                  ) : (
                    completedQueue.map((p) => (
                      <div key={p.id} style={{ paddingBottom: '12px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                        <h4 style={{ margin: '0 0 4px 0', textDecoration: 'line-through', color: 'var(--text-muted)' }}>{p.fullName}</h4>
                        <p style={{ margin: 0, color: 'var(--primary-color)', fontSize: '12px' }}>Prescribed & Dispatched</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PATIENT DIRECTORY */}
        {activeTab === 'patients' && (
          <div className="fade-in">
            <div className="flex-between" style={{ marginBottom: '24px' }}>
              <div>
                <h2>History</h2>
                <p style={{ color: 'var(--text-muted)' }}>Yesterday & Today's Consultations</p>
              </div>
              <div style={{ position: 'relative', width: '300px' }}>
                <input
                  type="text"
                  placeholder="Search by Name or Phone..."
                  className="glass-input"
                  style={{ paddingLeft: '40px' }}
                  value={patientSearch}
                  onChange={e => setPatientSearch(e.target.value)}
                />
                <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              </div>
            </div>

            {/* Filter Bar */}
            <div className="glass-panel" style={{ padding: '20px', marginBottom: '24px', display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-end', background: 'linear-gradient(145deg, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.4) 100%)', boxShadow: '0 4px 15px rgba(0,0,0,0.03)', border: '1px solid rgba(255,255,255,0.5)' }}>
              
              <div style={{ flex: '1 1 180px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '11px', fontWeight: '800', color: 'var(--primary-color)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Calendar size={12} /> Date
                </label>
                <input type="date" className="glass-input" style={{ width: '100%', backgroundColor: 'rgba(255,255,255,0.7)', border: '1px solid rgba(0,0,0,0.08)' }} value={historyDate} onChange={e => { setHistoryDate(e.target.value); setHistoryMonth(''); }} />
              </div>

              <div style={{ flex: '1 1 180px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '11px', fontWeight: '800', color: 'var(--primary-color)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Calendar size={12} /> Month
                </label>
                <input type="month" className="glass-input" style={{ width: '100%', backgroundColor: 'rgba(255,255,255,0.7)', border: '1px solid rgba(0,0,0,0.08)' }} value={historyMonth} onChange={e => { setHistoryMonth(e.target.value); setHistoryDate(''); }} />
              </div>

              <div style={{ flex: '1 1 140px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '11px', fontWeight: '800', color: 'var(--primary-color)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Users size={12} /> Source
                </label>
                <select className="glass-input" style={{ width: '100%', backgroundColor: 'rgba(255,255,255,0.7)', border: '1px solid rgba(0,0,0,0.08)' }} value={historySource} onChange={e => setHistorySource(e.target.value)}>
                  <option value="All Sources">All Sources</option>
                  <option value="Walk-in">Walk-in</option>
                  <option value="Online">Online</option>
                  <option value="Practo">Practo</option>
                  <option value="Justdial">Justdial</option>
                  <option value="Google">Google</option>
                  <option value="Facebook">Facebook</option>
                  <option value="Instagram">Instagram</option>
                </select>
              </div>

              <div style={{ flex: '1 1 140px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '11px', fontWeight: '800', color: 'var(--primary-color)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Clipboard size={12} /> Status
                </label>
                <select className="glass-input" style={{ width: '100%', backgroundColor: 'rgba(255,255,255,0.7)', border: '1px solid rgba(0,0,0,0.08)' }} value={historyStatus} onChange={e => setHistoryStatus(e.target.value)}>
                  <option value="All Statuses">All Statuses</option>
                  <option value="waiting">Waiting</option>
                  <option value="in-consultation">In Consultation</option>
                  <option value="completed">Completed</option>
                  <option value="done">Done</option>
                </select>
              </div>

              <div style={{ flex: '1 1 140px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '11px', fontWeight: '800', color: 'var(--primary-color)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={12} /> Branch
                </label>
                <select className="glass-input" style={{ width: '100%', backgroundColor: 'rgba(255,255,255,0.7)', border: '1px solid rgba(0,0,0,0.08)' }} value={historyBranch} onChange={e => setHistoryBranch(e.target.value)}>
                  <option value="All Branches">All Branches</option>
                  <option value="KPHB">KPHB</option>
                  <option value="Chandnagar">Chandnagar</option>
                  <option value="Dilshuknagar">Dilshuknagar</option>
                  <option value="Nallagandla">Nallagandla</option>
                </select>
              </div>
              
              <div style={{ flex: '1 1 100%', display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
                <button className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', padding: '8px 16px', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.2)' }} onClick={() => { setHistoryDate(''); setHistoryMonth(''); setHistorySource('All Sources'); setHistoryStatus('All Statuses'); setHistoryBranch('All Branches'); setPatientSearch(''); }}>
                  <X size={14} /> Clear Filters
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {filteredPatientsList.length === 0 ? (
                <div className="glass-panel" style={{ padding: '40px', textAlign: 'center' }}>
                  <div style={{ fontSize: '40px', marginBottom: '16px', opacity: 0.5 }}>📭</div>
                  <h3 style={{ color: 'var(--text-main)', margin: '0 0 8px 0' }}>No Consultations Found</h3>
                  <p style={{ color: 'var(--text-muted)', margin: 0 }}>Try adjusting your filters to see more history.</p>
                </div>
              ) : (
                filteredPatientsList.map(p => (
                  <div key={p.id} className="glass-panel" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '20px', transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'pointer', background: 'linear-gradient(90deg, rgba(37, 142, 200, 0.05) 0%, rgba(255,255,255,0) 100%)', borderLeft: `4px solid ${p.status === 'completed' || p.status === 'done' ? '#10b981' : '#f59e0b'}` }}
                       onMouseEnter={e => { e.currentTarget.style.transform = 'translateX(4px)'; e.currentTarget.style.boxShadow = '0 8px 16px rgba(0,0,0,0.05)'; }}
                       onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none'; }}
                       onClick={() => handleOpenHistoryModal(p)}>
                    
                    {/* Patient Info Column */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: '1 1 250px' }}>
                      <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--primary-color)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '18px', boxShadow: '0 4px 10px rgba(37, 142, 200, 0.3)' }}>
                        {p.fullName ? p.fullName.charAt(0).toUpperCase() : '?'}
                      </div>
                      <div>
                        <h4 style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: '700', color: 'var(--text-main)' }}>{p.fullName}</h4>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12px', color: 'var(--text-muted)' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Phone size={12} /> {p.phone || 'N/A'}</span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><User size={12} /> Age: {p.age || 'N/A'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Visit Info Column */}
                    <div style={{ flex: '1 1 200px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div style={{ fontSize: '13px', color: 'var(--text-main)', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={14} color="var(--primary-color)" /> {p.appointmentDate || p.dateString || 'N/A'}
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--text-main)', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <MapPin size={14} color="#8b5cf6" /> {p.branchName || 'N/A'}
                      </div>
                    </div>

                    {/* Clinical Info Column */}
                    <div style={{ flex: '2 1 300px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ fontSize: '12px', color: 'var(--text-main)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        <strong style={{ color: 'var(--text-muted)' }}>Complaint:</strong> {p.complaint || p.subject || 'N/A'}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-main)', display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        <strong style={{ color: 'var(--text-muted)' }}>Notes:</strong> {p.prescriptionNotes || 'N/A'}
                      </div>
                    </div>

                    {/* Status & Action Column */}
                    <div style={{ flex: '0 0 120px', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                      <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: '800', backgroundColor: p.status === 'completed' || p.status === 'done' ? '#d1fae5' : '#fef3c7', color: p.status === 'completed' || p.status === 'done' ? '#059669' : '#d97706', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        {p.status || 'Unknown'}
                      </span>
                      {p.followUpDate && (
                        <div style={{ fontSize: '11px', color: '#f59e0b', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={12} /> F/U: {p.followUpDate}
                        </div>
                      )}
                    </div>

                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: PACKAGE MEMBERS */}
        {activeTab === 'packages' && (
          <div className="fade-in">
            <PackageMembers />
          </div>
        )}

        {/* TAB 4: LEAVE REQUESTS */}
        {activeTab === 'leave' && (
          <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: '0.8fr 1.2fr', gap: '30px' }}>
            <div>
              <h3 style={{ marginBottom: '16px' }}>Apply For Leave</h3>
              <div className="glass-panel" style={{ padding: '24px' }}>
                <form onSubmit={handleApplyLeave}>
                  <div className="form-group">
                    <label className="form-label">Leave Category</label>
                    <select
                      className="glass-input"
                      value={leaveForm.category}
                      onChange={e => setLeaveForm({ ...leaveForm, category: e.target.value })}
                    >
                      <option value="Casual">Casual Leave</option>
                      <option value="Sick">Sick Leave</option>
                      <option value="Earned">Earned Leave</option>
                      <option value="Other">Other Leave</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <input
                      type="date"
                      className="glass-input"
                      required
                      value={leaveForm.startDate}
                      onChange={e => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <input
                      type="date"
                      className="glass-input"
                      required
                      value={leaveForm.endDate}
                      onChange={e => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reason</label>
                    <textarea
                      className="glass-input"
                      rows={3}
                      required
                      placeholder="Explain the reason for leave..."
                      value={leaveForm.reason}
                      onChange={e => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                    />
                  </div>
                  <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={submittingLeave}>
                    {submittingLeave ? 'Submitting...' : 'Submit Application'}
                  </button>
                </form>
              </div>
            </div>

            <div>
              <h3 style={{ marginBottom: '16px' }}>Leave Status History</h3>
              <div className="table-container glass-panel">
                <table>
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Duration</th>
                      <th>Reason</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaveList.length === 0 ? (
                      <tr>
                        <td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No leaves applied yet.</td>
                      </tr>
                    ) : (
                      leaveList.map(item => (
                        <tr key={item.id}>
                          <td><strong>{item.category || item.leaveType}</strong></td>
                          <td>{item.startDate} to {item.endDate}</td>
                          <td>{item.reason}</td>
                          <td>
                            <span className={`badge ${item.status === 'approved' ? 'badge-primary' : item.status === 'rejected' ? 'badge-secondary' : ''}`}>
                              {item.status?.toUpperCase()}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: MY ATTENDANCE */}
        {activeTab === 'attendance' && (
          <div className="fade-in">
            <h2 style={{ marginBottom: '24px' }}>My Attendance Punch Logs</h2>
            <div className="table-container glass-panel">
              <table>
                <thead>
                  <tr>
                    <th>Action</th>
                    <th>Date / Time</th>
                    <th>Device</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceLogs.length === 0 ? (
                    <tr>
                      <td colSpan="3" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No logs recorded.</td>
                    </tr>
                  ) : (
                    attendanceLogs.map(l => (
                      <tr key={l.id}>
                        <td>
                          <span className={`badge ${l.action === 'login' ? 'badge-primary' : 'badge-secondary'}`}>
                            {l.action?.toUpperCase() === 'LOGIN' ? 'PUNCH IN' : 'PUNCH OUT'}
                          </span>
                        </td>
                        <td>{l.timestamp?.toDate ? l.timestamp.toDate().toLocaleString('en-IN') : 'N/A'}</td>
                        <td>{l.device || 'Mobile App'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: MY PAYSLIPS */}
        {activeTab === 'payslips' && (
          <div className="fade-in">
            <h2 style={{ marginBottom: '24px' }}>My Payslip History</h2>
            <div className="table-container glass-panel">
              <table>
                <thead>
                  <tr>
                    <th>Month / Year</th>
                    <th>Base Salary</th>
                    <th>Bonus</th>
                    <th>Deductions</th>
                    <th>Net Paid</th>
                    <th>Date Paid</th>
                  </tr>
                </thead>
                <tbody>
                  {payslips.length === 0 ? (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No payslips generated.</td>
                    </tr>
                  ) : (
                    payslips.map(p => (
                      <tr key={p.id}>
                        <td><strong>{p.month} {p.year}</strong></td>
                        <td>₹{p.amount?.toLocaleString('en-IN')}</td>
                        <td>₹{p.bonus?.toLocaleString('en-IN')}</td>
                        <td>₹{p.deductions?.toLocaleString('en-IN')}</td>
                        <td style={{ color: 'var(--primary-color)', fontWeight: 'bold' }}>₹{p.netSalary?.toLocaleString('en-IN')}</td>
                        <td>{p.amountDate || 'N/A'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 7: NOTIFICATIONS */}
        {activeTab === 'notifications' && (
          <div className="fade-in">
            <h2 style={{ marginBottom: '24px' }}>System Notifications</h2>
            <div className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {notifications.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', margin: 0 }}>No notifications found.</p>
              ) : (
                notifications.map(n => (
                  <div key={n.id} style={{ padding: '16px', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', borderLeft: '4px solid var(--primary-color)' }}>
                    <h4 style={{ margin: '0 0 4px 0' }}>{n.title}</h4>
                    <p style={{ margin: '0 0 8px 0', fontSize: '13px', color: 'var(--text-muted)' }}>{n.body}</p>
                    <small style={{ color: 'rgba(255,255,255,0.3)' }}>{n.createdAt?.toDate ? n.createdAt.toDate().toLocaleString('en-IN') : 'N/A'}</small>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>

      {/* Full-Screen Consultation Page View (Not a modal) */}
      {selectedPatient && (
        <main className="main-content fade-in" style={{ padding: 0, display: 'flex', flexDirection: 'column', backgroundColor: '#f8fafc', overflow: 'hidden' }}>
          {/* Top Navbar for Consultation */}
          <div style={{ padding: '16px 32px', backgroundColor: '#fff', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0, fontSize: '18px', color: '#1e293b', fontWeight: '700' }}>Active Consultation</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '14px', fontWeight: '700', color: '#1e293b' }}>Dr. {userData?.name || 'S.A Rahman'}</div>
                <div style={{ fontSize: '12px', color: '#64748b' }}>Doctor</div>
              </div>
              <div style={{ width: '40px', height: '40px', borderRadius: '20px', backgroundColor: '#fbeafa', color: '#d946ef', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '16px' }}>
                {userData?.name?.charAt(0) || 'D'}
              </div>
              <button onClick={() => setSelectedPatient(null)} style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '8px' }}>
                <LogOut size={20} />
              </button>
            </div>
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', backgroundColor: '#f8fafc' }}>
            {/* Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '32px', fontFamily: '"Inter", "Roboto", sans-serif' }}>
              
              <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: '40px', maxWidth: '1200px', margin: '0 auto' }}>
                
                {/* Left Column: Patient Profile & History */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  
                  {/* Main Profile Card */}
                  <div style={{ backgroundColor: '#fff', borderRadius: '12px', padding: '24px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
                    
                    <div style={{ marginBottom: '24px' }}>
                      <h3 style={{ margin: '0 0 12px 0', fontSize: '20px', color: '#0f172a', fontWeight: '800' }}>{selectedPatient.fullName}</h3>
                      
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px', color: '#475569', fontWeight: '500' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Phone size={16} color="#64748b" /> {selectedPatient.phone || 'N/A'}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <MapPin size={16} color="#64748b" /> {selectedPatient.branchName || 'N/A'}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginTop: '4px' }}>
                          <Clipboard size={16} color="#258ec8" style={{ marginTop: '2px' }} />
                          <span style={{ color: '#0f172a', fontWeight: '600' }}>Subject: {selectedPatient.complaint || selectedPatient.subject || selectedPatient.symptoms || 'No specific subject'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Package Member Box */}
                    {selectedPatient.packageId ? (
                      <div style={{ backgroundColor: '#f8fafc', borderRadius: '12px', padding: '16px', border: '1px solid #e2e8f0', marginBottom: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ backgroundColor: '#258ec8', borderRadius: '6px', padding: '6px' }}><Award size={16} color="#fff" /></div>
                            <span style={{ fontWeight: '700', color: '#258ec8', fontSize: '14px' }}>Package Member</span>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '10px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Duration</div>
                            <div style={{ fontSize: '13px', color: '#0f172a', fontWeight: '700' }}>{patientPackage?.startDate || 'N/A'} to {patientPackage?.endDate || 'N/A'}</div>
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                          <div>
                            <div style={{ fontSize: '10px', color: '#64748b', fontWeight: '700', textTransform: 'uppercase' }}>Total Package</div>
                            <div style={{ fontSize: '16px', color: '#0f172a', fontWeight: '800' }}>₹{patientPackage?.totalAmount || 0}</div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '10px', color: '#22c55e', fontWeight: '700', textTransform: 'uppercase' }}>Paid So Far</div>
                            <div style={{ fontSize: '16px', color: '#22c55e', fontWeight: '800' }}>₹{patientPackage?.paidAmount || 0}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: '10px', color: '#f59e0b', fontWeight: '700', textTransform: 'uppercase' }}>Pending Pay</div>
                            <div style={{ fontSize: '16px', color: '#f59e0b', fontWeight: '800' }}>₹{patientPackage?.balanceAmount || 0}</div>
                          </div>
                        </div>

                        <div style={{ fontSize: '10px', color: '#94a3b8', textAlign: 'center', fontStyle: 'italic' }}>
                          Patient can pay installments at the reception anytime.
                        </div>
                      </div>
                    ) : (
                      <div style={{ marginBottom: '24px' }}>
                        {!showPackageForm ? (
                          <div style={{ backgroundColor: '#f8fafc', borderRadius: '12px', padding: '16px', border: '1px dashed #cbd5e1', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ fontSize: '13px', color: '#64748b', fontWeight: '500' }}>No active package.</div>
                            <button onClick={() => setShowPackageForm(true)} style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', padding: '6px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '700', color: '#258ec8', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
                              <Plus size={14} /> Add Package Member
                            </button>
                          </div>
                        ) : (
                          <div style={{ backgroundColor: '#f0f9ff', borderRadius: '12px', padding: '16px', border: '1px solid #bae6fd' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                              <h4 style={{ margin: 0, fontSize: '14px', color: '#0369a1', fontWeight: '700' }}>Register Package</h4>
                              <button onClick={() => setShowPackageForm(false)} style={{ background: 'transparent', border: 'none', color: '#0369a1', cursor: 'pointer' }}><X size={16}/></button>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                              <div>
                                <label style={{ fontSize: '11px', fontWeight: '700', color: '#0284c7', textTransform: 'uppercase' }}>Total Value (₹)</label>
                                <input type="number" placeholder="Amount" value={newPackageAmount} onChange={(e) => setNewPackageAmount(e.target.value)} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #bae6fd', outline: 'none', marginTop: '4px' }} />
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                <div>
                                  <label style={{ fontSize: '11px', fontWeight: '700', color: '#0284c7', textTransform: 'uppercase' }}>Start Date</label>
                                  <input type="date" value={newPackageStartDate} onChange={(e) => setNewPackageStartDate(e.target.value)} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #bae6fd', outline: 'none', marginTop: '4px' }} />
                                </div>
                                <div>
                                  <label style={{ fontSize: '11px', fontWeight: '700', color: '#0284c7', textTransform: 'uppercase' }}>End Date</label>
                                  <input type="date" value={newPackageEndDate} onChange={(e) => setNewPackageEndDate(e.target.value)} style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #bae6fd', outline: 'none', marginTop: '4px' }} />
                                </div>
                              </div>
                              <button onClick={handleAddPackage} disabled={savingPackage} style={{ backgroundColor: '#0ea5e9', color: '#fff', border: 'none', padding: '10px', borderRadius: '6px', fontWeight: '700', marginTop: '8px', cursor: 'pointer' }}>
                                {savingPackage ? 'Saving...' : 'Add Package'}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                  </div>

                  {/* Medical History Card */}
                  <div style={{ backgroundColor: '#f0f9ff', borderRadius: '12px', padding: '24px', border: '1px solid #bae6fd', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
                      <Clock size={18} color="#258ec8" />
                      <h3 style={{ margin: 0, fontSize: '15px', color: '#258ec8', fontWeight: '700' }}>Medical History</h3>
                    </div>

                    {!medicalHistory ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px 0', opacity: 0.5 }}>
                        <div style={{ width: '40px', height: '40px', border: '2px solid #cbd5e1', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px' }}>
                          <div style={{ width: '20px', height: '2px', backgroundColor: '#cbd5e1', transform: 'rotate(-45deg)' }}></div>
                        </div>
                        <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>No previous visits recorded for this patient.</span>
                      </div>
                    ) : (
                      <textarea
                        value={medicalHistory}
                        onChange={(e) => setMedicalHistory(e.target.value)}
                        placeholder="Enter medical history..."
                        style={{ width: '100%', minHeight: '100px', backgroundColor: 'transparent', border: 'none', color: '#1e293b', fontSize: '14px', resize: 'none', outline: 'none' }}
                      />
                    )}
                  </div>

                </div>

                {/* Right Column: Digital Prescription Form */}
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <form onSubmit={handleSavePrescription} style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                    
                    <div>
                      <h3 style={{ margin: '0 0 24px 0', fontSize: '18px', color: '#0f172a', fontWeight: '700' }}>Digital Prescription</h3>
                      
                      <div style={{ marginBottom: '24px' }}>
                        <label style={{ fontSize: '13px', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '12px' }}>Diagnosis Notes</label>
                        <textarea
                          required
                          placeholder="Enter detailed clinical notes and diagnosis..."
                          value={prescriptionText}
                          onChange={(e) => setPrescriptionText(e.target.value)}
                          style={{ width: '100%', height: '140px', backgroundColor: '#fff', border: '1px solid #e2e8f0', color: '#1e293b', padding: '16px', borderRadius: '8px', fontFamily: 'inherit', fontSize: '14px', resize: 'none', outline: 'none', boxShadow: '0 1px 2px rgba(0,0,0,0.01)' }}
                          onFocus={(e) => e.target.style.borderColor = '#258ec8'}
                          onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
                        />
                      </div>

                      <div style={{ marginBottom: '32px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                          <label style={{ fontSize: '13px', fontWeight: '600', color: '#475569' }}>Medicines</label>
                          <button type="button" onClick={() => { setMedicines([...medicines, {name: '', type: 'Tablet', timing: '1-0-1'}]); }} style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', padding: '6px 12px', borderRadius: '16px', fontSize: '12px', fontWeight: '600', color: '#475569', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
                            <Plus size={14} color="#258ec8" /> Add Row
                          </button>
                        </div>
                        
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                          {medicines.map((med, index) => (
                            <div key={index} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 40px', gap: '12px', alignItems: 'center' }}>
                              <div>
                                {index === 0 && <div style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '6px' }}>Medicine Name</div>}
                                <input type="text" placeholder="Name..." value={med.name} onChange={(e) => { const newMeds = [...medicines]; newMeds[index].name = e.target.value; setMedicines(newMeds); }} style={{ width: '100%', backgroundColor: '#fff', border: '1px solid #e2e8f0', padding: '12px', borderRadius: '8px', fontSize: '14px', outline: 'none', color: '#1e293b' }} />
                              </div>
                              <div>
                                {index === 0 && <div style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '6px' }}>Type</div>}
                                <select value={med.type} onChange={(e) => { const newMeds = [...medicines]; newMeds[index].type = e.target.value; setMedicines(newMeds); }} style={{ width: '100%', backgroundColor: '#fff', border: '1px solid #e2e8f0', padding: '12px', borderRadius: '8px', fontSize: '14px', outline: 'none', color: '#1e293b' }}>
                                  <option value="Tablet">Tablet</option>
                                  <option value="Drops">Drops</option>
                                  <option value="Syrup">Syrup</option>
                                  <option value="Ointment">Ointment</option>
                                </select>
                              </div>
                              <div>
                                {index === 0 && <div style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '6px' }}>Dosage</div>}
                                <input type="text" placeholder="e.g. 1-0-1" value={med.timing} onChange={(e) => { const newMeds = [...medicines]; newMeds[index].timing = e.target.value; setMedicines(newMeds); }} style={{ width: '100%', backgroundColor: '#fff', border: '1px solid #e2e8f0', padding: '12px', borderRadius: '8px', fontSize: '14px', outline: 'none', color: '#1e293b' }} />
                              </div>
                              <div style={{ display: 'flex', alignItems: 'flex-end', height: '100%', paddingBottom: index === 0 ? '0' : '0' }}>
                                <button type="button" onClick={() => setMedicines(medicines.filter((_, i) => i !== index))} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px 0 12px 12px' }}>
                                  <X size={18} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div style={{ marginBottom: '32px' }}>
                        <h3 style={{ margin: '0 0 16px 0', fontSize: '15px', color: '#0f172a', fontWeight: '700' }}>Physical Prescription (Optional)</h3>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <input 
                            type="file" 
                            multiple
                            accept="image/*,.pdf"
                            onChange={(e) => setPrescriptionFiles(Array.from(e.target.files))}
                            style={{ 
                              fontSize: '13px', 
                              color: '#475569',
                              backgroundColor: '#f8fafc',
                              padding: '8px',
                              borderRadius: '8px',
                              border: '1px solid #e2e8f0',
                              width: '100%',
                              cursor: 'pointer'
                            }} 
                          />
                        </div>
                        <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '8px' }}>Upload one or multiple photos of the handwritten prescription. {prescriptionFiles.length > 0 && <strong style={{color: '#0ea5e9'}}>{prescriptionFiles.length} file(s) selected.</strong>}</div>
                      </div>

                      <div>
                        <h3 style={{ margin: '0 0 16px 0', fontSize: '15px', color: '#0f172a', fontWeight: '700' }}>Follow-up Recommendation</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                          <div>
                            <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '8px' }}>Follow-up Interval</label>
                            <select value={followUpInterval} onChange={(e) => setFollowUpInterval(e.target.value)} style={{ width: '100%', backgroundColor: '#fff', border: '1px solid #e2e8f0', color: '#1e293b', padding: '12px 16px', borderRadius: '8px', fontSize: '14px', outline: 'none' }}>
                              <option value="No Follow-up">No Follow-up</option>
                              <option value="15 days">15 Days</option>
                              <option value="1 month">1 Month</option>
                              <option value="2 months">2 Months</option>
                            </select>
                          </div>
                          <div>
                            <label style={{ fontSize: '12px', fontWeight: '600', color: '#475569', display: 'block', marginBottom: '8px' }}>Preferred Follow-up Date</label>
                            <input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} style={{ width: '100%', backgroundColor: '#fff', border: '1px solid #e2e8f0', color: '#1e293b', padding: '12px 16px', borderRadius: '8px', fontSize: '14px', outline: 'none' }} />
                          </div>
                        </div>
                      </div>

                      <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'flex-end' }}>
                        <button type="submit" style={{ padding: '14px 32px', fontSize: '15px', fontWeight: '700', borderRadius: '8px', backgroundColor: '#258ec8', color: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 6px rgba(37, 142, 200, 0.2)' }} disabled={submitting}>
                          {submitting ? 'Saving...' : 'Submit Consultation'}
                        </button>
                      </div>

                    </div>
                  </form>
                </div>

              </div>
            </div>
          </div>
        </main>
      )}

      {/* Patient History Modal */}
      {selectedHistoryPatient && (
        <div className="modal-overlay" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} onClick={() => setSelectedHistoryPatient(null)}>
          <div className="glass-panel slide-in" style={{ width: '90%', maxWidth: '800px', maxHeight: '90vh', overflowY: 'auto', padding: '30px', position: 'relative', background: '#fff' }} onClick={e => e.stopPropagation()}>
            <button onClick={() => setSelectedHistoryPatient(null)} style={{ position: 'absolute', top: '20px', right: '20px', background: 'var(--bg-light)', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <X size={20} />
            </button>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'var(--primary-color)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '24px', boxShadow: '0 4px 10px rgba(37, 142, 200, 0.3)' }}>
                {selectedHistoryPatient.fullName ? selectedHistoryPatient.fullName.charAt(0).toUpperCase() : '?'}
              </div>
              <div>
                <h2 style={{ margin: '0 0 4px 0', color: 'var(--text-main)', fontSize: '24px' }}>{selectedHistoryPatient.fullName}</h2>
                <div style={{ display: 'flex', gap: '16px', color: 'var(--text-muted)', fontSize: '14px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Phone size={14} /> {selectedHistoryPatient.phone || 'N/A'}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><User size={14} /> Age: {selectedHistoryPatient.age || 'N/A'}</span>
                </div>
              </div>
            </div>
            
            <h3 style={{ marginBottom: '16px', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={18} color="var(--primary-color)" /> Full Patient History
            </h3>
            
            {loadingHistoryVisits ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>Loading past visits...</div>
            ) : historyPatientVisits.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-light)', borderRadius: '12px' }}>No past visits found.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {historyPatientVisits.map((v, idx) => (
                  <div key={v.id} style={{ padding: '20px', background: 'var(--bg-light)', borderRadius: '12px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(0,0,0,0.05)', paddingBottom: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span style={{ background: 'var(--primary-color)', color: '#fff', padding: '4px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold' }}>Visit {historyPatientVisits.length - idx}</span>
                        <strong style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-main)', fontSize: '15px' }}><Calendar size={14} /> {v.appointmentDate || v.dateString || 'Unknown Date'}</strong>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span style={{ fontSize: '13px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}><MapPin size={12} /> {v.branchName || 'N/A'}</span>
                        <span style={{ fontSize: '11px', fontWeight: 'bold', padding: '4px 10px', borderRadius: '20px', backgroundColor: v.status === 'completed' || v.status === 'done' ? '#d1fae5' : '#f1f5f9', color: v.status === 'completed' || v.status === 'done' ? '#059669' : '#64748b', textTransform: 'uppercase' }}>{v.status || 'Unknown'}</span>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                      <div>
                        <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px' }}>Chief Complaint</div>
                        <div style={{ fontSize: '14px', color: 'var(--text-main)' }}>{v.complaint || v.subject || 'N/A'}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px' }}>Doctor Consulted</div>
                        <div style={{ fontSize: '14px', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '4px' }}><User size={14} /> {v.doctor || v.doctorName || 'N/A'}</div>
                      </div>
                    </div>

                    <div style={{ background: '#fff', padding: '16px', borderRadius: '8px', borderLeft: '4px solid var(--primary-color)' }}>
                      <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>Prescription Notes</div>
                      <div style={{ fontSize: '14px', color: 'var(--text-main)', whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>{v.prescriptionNotes || v.diagnosisNotes || 'No notes provided.'}</div>
                    </div>
                    
                    {v.medicines && v.medicines.length > 0 && (
                      <div style={{ marginTop: '4px' }}>
                        <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '8px' }}>Medicines</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {v.medicines.map((m, mIdx) => (
                            <div key={mIdx} style={{ fontSize: '13px', background: '#fff', padding: '8px 12px', borderRadius: '6px', display: 'flex', justifyContent: 'space-between' }}>
                              <span><strong>{m.name}</strong> <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>({m.type})</span></span>
                              <span>{m.timing}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {v.followUpDate && (
                      <div style={{ marginTop: '8px', fontSize: '13px', color: '#f59e0b', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Clock size={14} /> Recommended Follow-up: {v.followUpDate}
                      </div>
                    )}

                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};

export default DoctorDashboard;
